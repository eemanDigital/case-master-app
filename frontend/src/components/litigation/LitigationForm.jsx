import { Fragment, useState, useEffect, useMemo, useCallback, memo } from "react";
import { Form, Input, Select, DatePicker, InputNumber, Button, Card, Row, Col, Divider, Descriptions, Tag, Space, Alert } from "antd";
import {
  SaveOutlined,
  PlusOutlined,
  MinusCircleOutlined,
  UserOutlined,
  FileTextOutlined,
} from "@ant-design/icons";
import PropTypes from "prop-types";
import dayjs from "dayjs";
import {
  COURT_TYPES,
  COMMENCEMENT_MODES,
  CASE_STAGES,
  NIGERIAN_STATES,
  DATE_FORMAT,
  MATTER_STATUS,
  PROCESS_STATUS,
  MOTION_OUTCOMES,
} from "../../utils/litigationConstants";

const { Option } = Select;
const { TextArea } = Input;

const formatProcessesForForm = (processes = []) =>
  processes.map((process) => ({
    ...process,
    filingDate: process.filingDate ? dayjs(process.filingDate) : null,
    decisionDate: process.decisionDate ? dayjs(process.decisionDate) : null,
  }));

const formatProcessesForSubmit = (processes = []) =>
  processes.map((process) => ({
    ...process,
    filingDate: process.filingDate?.toISOString() || null,
    decisionDate: process.decisionDate?.toISOString() || null,
  }));

const formatPartyForForm = (party) => {
  if (!party) return undefined;
  const members = (party.name || []).map((member) => ({
    ...member,
    processesFiled: formatProcessesForForm(member.processesFiled),
  }));
  let legacyProcesses = formatProcessesForForm(party.processesFiled);

  if (
    members.length === 1 &&
    !members[0].processesFiled?.length &&
    legacyProcesses.length
  ) {
    members[0].processesFiled = legacyProcesses;
    legacyProcesses = [];
  }

  return {
    ...party,
    name: members,
    processesFiled: legacyProcesses,
  };
};

const formatPartyForSubmit = (party) => ({
  ...party,
  name: party.name?.map((member) => ({
    ...member,
    processesFiled: formatProcessesForSubmit(member.processesFiled),
  })),
  processesFiled: formatProcessesForSubmit(party.processesFiled),
});

const MotionDecisionFields = ({ processPath }) => {
  const processName = Form.useWatch([...processPath, "name"]);
  const motionOutcome = Form.useWatch([...processPath, "motionOutcome"]);
  const isMotion = /motion/i.test(processName || "");

  if (!isMotion) return null;

  return (
    <Row gutter={[12, 4]}>
      <Col xs={24} md={12}>
        <Form.Item
          name={[...processPath, "motionOutcome"]}
          label="Motion outcome"
          preserve={false}>
          <Select allowClear placeholder="Select outcome">
            {MOTION_OUTCOMES.map((outcome) => (
              <Option key={outcome.value} value={outcome.value}>
                {outcome.label}
              </Option>
            ))}
          </Select>
        </Form.Item>
      </Col>
      {motionOutcome && (
        <Col xs={24} md={12}>
          <Form.Item
            name={[...processPath, "decisionDate"]}
            label={`Date ${motionOutcome}`}
            rules={[{ required: true, message: "Decision date is required" }]}
            preserve={false}>
            <DatePicker
              className="w-full"
              format={DATE_FORMAT}
              placeholder="DD/MM/YYYY"
            />
          </Form.Item>
        </Col>
      )}
    </Row>
  );
};

MotionDecisionFields.propTypes = {
  processPath: PropTypes.arrayOf(
    PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
  ).isRequired,
};

const EXECUTION_METHODS = [
  { value: "writ-of-fifa", label: "Writ of Fieri Facias" },
  { value: "garnishee-proceedings", label: "Garnishee proceedings" },
  { value: "writ-of-possession", label: "Writ of possession" },
  { value: "writ-of-delivery", label: "Writ of delivery" },
  { value: "committal-proceedings", label: "Committal proceedings" },
  { value: "other", label: "Other" },
];

const EXECUTION_STATUSES = [
  { value: "pending", label: "Pending" },
  { value: "in-progress", label: "In progress" },
  { value: "stayed", label: "Stayed" },
  { value: "partially-satisfied", label: "Partially satisfied" },
  { value: "satisfied", label: "Satisfied" },
  { value: "unsatisfied", label: "Unsatisfied" },
  { value: "withdrawn", label: "Withdrawn" },
];

const ExecutionCard = ({ form }) => {
  const currentStage = Form.useWatch("currentStage", form);
  if (currentStage !== "execution") return null;

  return (
    <Card title="Judgment Execution" className="mb-6">
      <Alert
        className="mb-4"
        type="info"
        showIcon
        message="Record the enforcement process and its status. Confirm applicable court rules and deadlines for the relevant jurisdiction."
      />
      <Row gutter={16}>
        <Col xs={24} md={8}>
          <Form.Item
            name={["execution", "applicationDate"]}
            label="Application date"
            rules={[{ required: true, message: "Application date is required" }]}>
            <DatePicker
              style={{ width: "100%" }}
              format={DATE_FORMAT}
              placeholder="Select application date"
            />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item
            name={["execution", "method"]}
            label="Enforcement method"
            rules={[
              { required: true, message: "Select an enforcement method" },
            ]}>
            <Select options={EXECUTION_METHODS} placeholder="Select method" />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item
            name={["execution", "status"]}
            label="Execution status"
            rules={[{ required: true, message: "Select an execution status" }]}>
            <Select options={EXECUTION_STATUSES} />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item
            name={["execution", "processNumber"]}
            label="Process number">
            <Input
              placeholder="Enter the execution process number"
              maxLength={120}
            />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item name={["execution", "stayDate"]} label="Stay date">
            <DatePicker
              style={{ width: "100%" }}
              format={DATE_FORMAT}
              placeholder="Select stay date"
            />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item
            name={["execution", "satisfactionDate"]}
            label="Satisfaction date"
            dependencies={[["execution", "status"]]}
            rules={[
              ({ getFieldValue }) => ({
                required:
                  getFieldValue(["execution", "status"]) === "satisfied",
                message: "Satisfaction date is required",
              }),
            ]}>
            <DatePicker
              style={{ width: "100%" }}
              format={DATE_FORMAT}
              placeholder="Select satisfaction date"
            />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item
            name={["execution", "amountRecovered"]}
            label="Amount recovered (NGN)">
            <InputNumber style={{ width: "100%" }} min={0} />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item
            name={["execution", "amountOutstanding"]}
            label="Amount outstanding (NGN)">
            <InputNumber style={{ width: "100%" }} min={0} />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name={["execution", "notes"]} label="Execution notes">
            <Input.TextArea rows={3} maxLength={5000} showCount />
          </Form.Item>
        </Col>
      </Row>
    </Card>
  );
};

const PartyMembersList = ({ fieldName, label }) => (
  <Form.List name={fieldName}>
    {(fields, { add, remove }) => (
      <div className="space-y-4">
        {fields.map(({ key, name, ...restField }, index) => (
          <Card
            key={key}
            size="small"
            title={`${label} ${index + 1}`}
            extra={
              <Button
                type="text"
                danger
                icon={<MinusCircleOutlined />}
                onClick={() => remove(name)}
                aria-label={`Remove ${label.toLowerCase()} ${index + 1}`}
              />
            }>
            <Form.Item
              {...restField}
              name={[name, "name"]}
              label="Party name"
              rules={[{ required: true, message: "Party name is required" }]}>
              <Input placeholder={`Enter ${label.toLowerCase()} name`} />
            </Form.Item>

            <Form.List name={[name, "processesFiled"]}>
              {(processFields, { add: addProcess, remove: removeProcess }) => (
                <div className="space-y-3">
                  <Divider orientation="left" plain>
                    Processes filed by this party
                  </Divider>
                  {processFields.map(
                    (
                      {
                        key: processKey,
                        name: processName,
                        ...processRest
                      },
                      processIndex,
                    ) => (
                      <Fragment key={processKey}>
                        <Row
                          gutter={[12, 4]}
                          align="middle"
                          className="rounded-md bg-slate-50 p-3">
                        <Col xs={24} md={10}>
                          <Form.Item
                            {...processRest}
                            name={[processName, "name"]}
                            label={`Process ${processIndex + 1}`}
                            rules={[
                              {
                                required: true,
                                message: "Process name is required",
                              },
                            ]}>
                            <Input placeholder="e.g., Statement of Claim" />
                          </Form.Item>
                        </Col>
                        <Col xs={24} md={6}>
                          <Form.Item
                            {...processRest}
                            name={[processName, "filingDate"]}
                            label="Filing date">
                            <DatePicker
                              className="w-full"
                              format={DATE_FORMAT}
                              placeholder="DD/MM/YYYY"
                            />
                          </Form.Item>
                        </Col>
                        <Col xs={20} md={6}>
                          <Form.Item
                            {...processRest}
                            name={[processName, "status"]}
                            label="Status"
                            initialValue="pending">
                            <Select>
                              {PROCESS_STATUS.map((status) => (
                                <Option
                                  key={status.value}
                                  value={status.value}>
                                  {status.label}
                                </Option>
                              ))}
                            </Select>
                          </Form.Item>
                        </Col>
                        <Col xs={4} md={2}>
                          <Button
                            type="text"
                            danger
                            icon={<MinusCircleOutlined />}
                            onClick={() => removeProcess(processName)}
                            aria-label={`Remove process ${processIndex + 1}`}
                          />
                        </Col>
                        </Row>
                        <MotionDecisionFields
                          processPath={[
                            ...[].concat(fieldName),
                            name,
                            "processesFiled",
                            processName,
                          ]}
                        />
                      </Fragment>
                    ),
                  )}
                  <Button
                    type="dashed"
                    icon={<PlusOutlined />}
                    onClick={() =>
                      addProcess({ status: "pending", filingDate: null })
                    }
                    block>
                    Add process for this {label.toLowerCase()}
                  </Button>
                </div>
              )}
            </Form.List>
          </Card>
        ))}
        <Button
          type="dashed"
          onClick={() => add({ processesFiled: [] })}
          icon={<PlusOutlined />}
          block>
          Add {label}
        </Button>
      </div>
    )}
  </Form.List>
);

PartyMembersList.propTypes = {
  fieldName: PropTypes.oneOfType([PropTypes.string, PropTypes.array]).isRequired,
  label: PropTypes.string.isRequired,
};

const MatterContextCard = memo(({ matter }) => {
  const clientName = useMemo(() => {
    if (!matter?.client) return "-";
    if (matter.client.companyName) return matter.client.companyName;
    return `${matter.client.firstName || ""} ${matter.client.lastName || ""}`.trim() || "-";
  }, [matter?.client]);

  const accountOfficers = useMemo(() => {
    if (!matter?.accountOfficer || !Array.isArray(matter.accountOfficer)) return [];
    return matter.accountOfficer.map((officer) => {
      if (officer.firstName || officer.lastName) {
        return `${officer.firstName || ""} ${officer.lastName || ""}`.trim();
      }
      return officer.label || officer.name || "Unknown";
    }).filter(Boolean);
  }, [matter?.accountOfficer]);

  return (
    <Alert
      type="info"
      icon={<FileTextOutlined />}
      message="Matter Information"
      description={
        <Descriptions size="small" column={4} className="mt-2">
          <Descriptions.Item label="Matter Number">
            <Tag color="blue">{matter?.matterNumber || "-"}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Title">{matter?.title || "-"}</Descriptions.Item>
          <Descriptions.Item label="Client">
            <Space>
              <UserOutlined />
              {clientName}
            </Space>
          </Descriptions.Item>
          <Descriptions.Item label="Account Officer(s)">
            <Space direction="vertical" size={0}>
              {accountOfficers.length > 0 ? (
                accountOfficers.map((name, idx) => (
                  <Tag key={idx}><UserOutlined /> {name}</Tag>
                ))
              ) : (
                "-"
              )}
            </Space>
          </Descriptions.Item>
          <Descriptions.Item label="Status">
            <Tag color={matter?.status === "active" ? "green" : matter?.status === "pending" ? "orange" : "default"}>
              {MATTER_STATUS.find(s => s.value === matter?.status)?.label || matter?.status || "-"}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Priority">
            <Tag color={
              matter?.priority === "urgent" ? "red" :
              matter?.priority === "high" ? "orange" :
              matter?.priority === "medium" ? "blue" : "gray"
            }>
              {matter?.priority || "-"}
            </Tag>
          </Descriptions.Item>
        </Descriptions>
      }
      className="mb-6"
    />
  );
});

MatterContextCard.displayName = "MatterContextCard";

const CourtCard = memo(({ form, showOtherCourt, setShowOtherCourt }) => {
  const currentStage = Form.useWatch("currentStage", form);
  const isPreFiling = currentStage === "pre-filing";

  const handleCourtChange = useCallback((value) => {
    setShowOtherCourt(value === "others");
    if (value !== "others") {
      form.setFieldValue("otherCourt", undefined);
    }
  }, [form, setShowOtherCourt]);

  return (
    <Card title="Court & Case Information" className="mb-6">
      {isPreFiling && (
        <Alert
          type="info"
          showIcon
          className="mb-4"
          message="Pre-filing matter"
          description="You can save the matter before a court assigns a suit number or filing date. Add the court details when the case is filed."
        />
      )}
      <Row gutter={16}>
        <Col xs={24} md={12}>
          <Form.Item
            name="suitNo"
            label="Suit / Charge Number"
            extra="Enter the court-assigned number after filing; leave blank while pre-filing."
            rules={[
              ...(isPreFiling
                ? []
                : [
                    {
                      required: true,
                      message: "Suit or charge number is required after filing",
                    },
                  ]),
              { min: 3, message: "Number must be at least 3 characters" },
            ]}>
            <Input placeholder="Assigned by the court" />
          </Form.Item>
        </Col>

        <Col xs={24} md={12}>
          <Form.Item
            name="courtName"
            label="Court Name"
            rules={
              isPreFiling
                ? []
                : [{ required: true, message: "Court name is required" }]
            }>
            <Select placeholder="Select court" showSearch optionFilterProp="children" onChange={handleCourtChange}>
              {COURT_TYPES.map((court) => (
                <Option key={court.value} value={court.value}>{court.label}</Option>
              ))}
            </Select>
          </Form.Item>
        </Col>

        {showOtherCourt && (
          <Col xs={24} md={12}>
            <Form.Item
              name="otherCourt"
              label="Specify Other Court"
              rules={[
                {
                  required: !isPreFiling,
                  message: "Please specify the court name",
                },
              ]}>
              <Input placeholder="Enter court name" />
            </Form.Item>
          </Col>
        )}

        <Col xs={24} md={8}>
          <Form.Item name="courtNo" label="Court Number">
            <Input placeholder="e.g., Court 1" />
          </Form.Item>
        </Col>

        <Col xs={24} md={8}>
          <Form.Item name="courtLocation" label="Court Location (City/Town)">
            <Input placeholder="e.g., Ikeja" />
          </Form.Item>
        </Col>

        <Col xs={24} md={8}>
          <Form.Item
            name="state"
            label="State / FCT"
            rules={
              isPreFiling
                ? []
                : [{ required: true, message: "State or FCT is required" }]
            }>
            <Select placeholder="Select state" showSearch optionFilterProp="children">
              {NIGERIAN_STATES.map((state) => (
                <Option key={state.value} value={state.value}>{state.label}</Option>
              ))}
            </Select>
          </Form.Item>
        </Col>

        <Col xs={24} md={12}>
          <Form.Item name="division" label="Judicial Division">
            <Input placeholder="Enter division, if known" />
          </Form.Item>
        </Col>
      </Row>

      <Divider orientation="left" plain>Judge(s)</Divider>

      <Form.List name={["judge"]}>
        {(fields, { add, remove }) => (
          <>
            {fields.map(({ key, name, ...restField }) => (
              <Row gutter={16} key={key} align="middle">
                <Col xs={22} md={20}>
                  <Form.Item {...restField} name={[name, "name"]} label={fields.length > 1 ? `Judge ${name + 1}` : "Judge (if assigned)"} rules={[{ min: 2, message: "Name must be at least 2 characters" }, { max: 100, message: "Name must be less than 100 characters" }]}>
                    <Input placeholder="Enter judge name, if assigned" />
                  </Form.Item>
                </Col>
                <Col xs={2} md={4}>
                  {fields.length > 1 && (
                    <MinusCircleOutlined className="text-red-500 cursor-pointer" onClick={() => remove(name)} />
                  )}
                </Col>
              </Row>
            ))}
            <Form.Item>
              <Button type="dashed" onClick={() => add()} icon={<PlusOutlined />} block>Add Judge</Button>
            </Form.Item>
          </>
        )}
      </Form.List>
    </Card>
  );
});

CourtCard.displayName = "CourtCard";

const CaseCommencementCard = memo(({ form, showOtherMode, setShowOtherMode }) => {
  const currentStage = Form.useWatch("currentStage", form);
  const isPreFiling = currentStage === "pre-filing";

  const handleModeChange = useCallback((value) => {
    setShowOtherMode(value === "other");
    if (value !== "other") {
      form.setFieldValue("otherModeOfCommencement", undefined);
    }
  }, [form, setShowOtherMode]);

  return (
    <Card title="Case Commencement" className="mb-6">
      <Row gutter={16}>
        <Col xs={24} md={12}>
          <Form.Item
            name="modeOfCommencement"
            label="Mode of Commencement"
            rules={
              isPreFiling
                ? []
                : [
                    {
                      required: true,
                      message: "Mode of commencement is required after filing",
                    },
                  ]
            }>
            <Select placeholder="Select mode of commencement" onChange={handleModeChange}>
              {COMMENCEMENT_MODES.map((mode) => (
                <Option key={mode.value} value={mode.value}>{mode.label}</Option>
              ))}
            </Select>
          </Form.Item>
        </Col>

        {showOtherMode && (
          <Col xs={24} md={12}>
            <Form.Item
              name="otherModeOfCommencement"
              label="Specify Other Mode"
              rules={[
                {
                  required: !isPreFiling,
                  message: "Please specify the mode",
                },
              ]}>
              <Input placeholder="Enter mode of commencement" />
            </Form.Item>
          </Col>
        )}

        <Col xs={24} md={8}>
          <Form.Item
            name="filingDate"
            label="Filing Date"
            rules={
              isPreFiling
                ? []
                : [{ required: true, message: "Filing date is required" }]
            }>
            <DatePicker style={{ width: "100%" }} format={DATE_FORMAT} placeholder="DD/MM/YYYY" />
          </Form.Item>
        </Col>

        <Col xs={24} md={8}>
          <Form.Item name="serviceDate" label="Service Date">
            <DatePicker style={{ width: "100%" }} format={DATE_FORMAT} placeholder="Select service date" />
          </Form.Item>
        </Col>

        <Col xs={24} md={8}>
          <Form.Item name="currentStage" label="Current Stage" rules={[{ required: true, message: "Current stage is required" }]}>
            <Select placeholder="Select current stage">
              {CASE_STAGES.map((stage) => (
                <Option key={stage.value} value={stage.value}>{stage.label}</Option>
              ))}
            </Select>
          </Form.Item>
        </Col>
      </Row>
    </Card>
  );
});

CaseCommencementCard.displayName = "CaseCommencementCard";

const PartiesCard = memo(() => {
  return (
    <Card title="Parties Information" className="mb-6">
      <Divider orientation="left" plain>First Party (Plaintiff/Claimant)</Divider>

      <Form.Item name={["firstParty", "description"]} label="Description" rules={[{ max: 1000, message: "Description too long" }]}>
        <TextArea rows={2} placeholder="e.g., Plaintiff, Claimant, Appellant" maxLength={1000} showCount />
      </Form.Item>

      <PartyMembersList
        fieldName={["firstParty", "name"]}
        label="Plaintiff / Applicant"
      />

      <Divider orientation="left" plain>Second Party (Defendant/Respondent)</Divider>

      <Form.Item name={["secondParty", "description"]} label="Description" rules={[{ max: 1000, message: "Description too long" }]}>
        <TextArea rows={2} placeholder="e.g., Defendant, Respondent, Appellee" maxLength={1000} showCount />
      </Form.Item>

      <PartyMembersList
        fieldName={["secondParty", "name"]}
        label="Defendant / Respondent"
      />

      <Divider orientation="left" plain>Other Parties (if applicable)</Divider>

      <Form.List name="otherParty">
        {(fields, { add, remove }) => (
          <>
            {fields.map(({ key, name, ...restField }) => (
              <div key={key} className="mb-4 p-4 border border-gray-200 rounded">
                <Row gutter={16}>
                  <Col xs={24}>
                    <Form.Item {...restField} name={[name, "description"]} label={`Other Party ${name + 1} Description`}>
                      <Input placeholder="e.g., Third Party, Intervenor" />
                    </Form.Item>
                  </Col>
                  <Col xs={24}>
                    <Form.List name={[name, "name"]}>
                      {(subFields, { add: addName, remove: removeName }) => (
                        <>
                          {subFields.map(({ key: subKey, name: subName, ...subRest }) => (
                            <Card
                              key={subKey}
                              size="small"
                              title={`Other party ${subName + 1}`}
                              className="mb-3">
                              <Row gutter={16} align="middle">
                                <Col xs={22}>
                                  <Form.Item {...subRest} name={[subName, "name"]} label="Party name">
                                    <Input placeholder="Enter name" />
                                  </Form.Item>
                                </Col>
                                <Col xs={2}>
                                  <MinusCircleOutlined className="text-red-500 cursor-pointer" onClick={() => removeName(subName)} />
                                </Col>
                              </Row>
                              <Form.List name={[subName, "processesFiled"]}>
                                {(processFields, { add: addProcess, remove: removeProcess }) => (
                                  <div className="space-y-3">
                                    <Divider orientation="left" plain>
                                      Processes filed by this party
                                    </Divider>
                                    {processFields.map(({ key: processKey, name: processName, ...processRest }, processIndex) => (
                                      <div key={processKey}>
                                      <Row gutter={[12, 4]} align="middle">
                                        <Col xs={24} md={10}>
                                          <Form.Item {...processRest} name={[processName, "name"]} label={`Process ${processIndex + 1}`} rules={[{ required: true, message: "Process name is required" }]}>
                                            <Input placeholder="e.g., Motion for Joinder" />
                                          </Form.Item>
                                        </Col>
                                        <Col xs={24} md={6}>
                                          <Form.Item {...processRest} name={[processName, "filingDate"]} label="Filing date">
                                            <DatePicker className="w-full" format={DATE_FORMAT} placeholder="DD/MM/YYYY" />
                                          </Form.Item>
                                        </Col>
                                        <Col xs={20} md={6}>
                                          <Form.Item {...processRest} name={[processName, "status"]} label="Status" initialValue="pending">
                                            <Select>
                                              {PROCESS_STATUS.map((status) => (
                                                <Option key={status.value} value={status.value}>{status.label}</Option>
                                              ))}
                                            </Select>
                                          </Form.Item>
                                        </Col>
                                        <Col xs={4} md={2}>
                                          <Button type="text" danger icon={<MinusCircleOutlined />} onClick={() => removeProcess(processName)} aria-label={`Remove process ${processIndex + 1}`} />
                                        </Col>
                                      </Row>
                                      <MotionDecisionFields processPath={["otherParty", name, "name", subName, "processesFiled", processName]} />
                                      </div>
                                    ))}
                                    <Button type="dashed" icon={<PlusOutlined />} onClick={() => addProcess({ status: "pending", filingDate: null })} block>
                                      Add process for this party
                                    </Button>
                                  </div>
                                )}
                              </Form.List>
                            </Card>
                          ))}
                          <Button type="dashed" onClick={() => addName()} icon={<PlusOutlined />} size="small" block>Add Name</Button>
                        </>
                      )}
                    </Form.List>
                  </Col>
                  <Col xs={24}>
                    <Button danger onClick={() => remove(name)} block>Remove Other Party</Button>
                  </Col>
                </Row>
              </div>
            ))}
            <Form.Item>
              <Button type="dashed" onClick={() => add()} icon={<PlusOutlined />} block>Add Other Party</Button>
            </Form.Item>
          </>
        )}
      </Form.List>
    </Card>
  );
});

PartiesCard.displayName = "PartiesCard";

const LitigationForm = ({
  initialValues,
  onSubmit,
  loading = false,
  mode = "create",
  matterData = null,
}) => {
  const [form] = Form.useForm();
  const [showOtherCourt, setShowOtherCourt] = useState(false);
  const [showOtherMode, setShowOtherMode] = useState(false);

  useEffect(() => {
    setShowOtherCourt(initialValues?.courtName === "others");
    setShowOtherMode(initialValues?.modeOfCommencement === "other");
  }, [initialValues]);

  useEffect(() => {
    return () => {
      form.resetFields();
    };
  }, [form]);

  const formattedInitialValues = useMemo(() => {
    if (!initialValues) return {};
    return {
      ...initialValues,
      filingDate: initialValues.filingDate ? dayjs(initialValues.filingDate) : null,
      serviceDate: initialValues.serviceDate ? dayjs(initialValues.serviceDate) : null,
      nextHearingDate: initialValues.nextHearingDate ? dayjs(initialValues.nextHearingDate) : null,
      lastHearingDate: initialValues.lastHearingDate ? dayjs(initialValues.lastHearingDate) : null,
      firstParty: formatPartyForForm(initialValues.firstParty),
      secondParty: formatPartyForForm(initialValues.secondParty),
      otherParty: initialValues.otherParty?.map(formatPartyForForm),
      execution: initialValues.execution
        ? {
            ...initialValues.execution,
            applicationDate: initialValues.execution.applicationDate
              ? dayjs(initialValues.execution.applicationDate)
              : null,
            stayDate: initialValues.execution.stayDate
              ? dayjs(initialValues.execution.stayDate)
              : null,
            satisfactionDate: initialValues.execution.satisfactionDate
              ? dayjs(initialValues.execution.satisfactionDate)
              : null,
          }
        : undefined,
    };
  }, [initialValues]);

  const handleSubmit = useCallback((values) => {
    const formattedValues = {
      ...values,
      filingDate: values.filingDate?.toISOString() || null,
      serviceDate: values.serviceDate?.toISOString() || null,
      nextHearingDate: values.nextHearingDate?.toISOString() || null,
      lastHearingDate: values.lastHearingDate?.toISOString() || null,
      execution: values.execution
        ? {
            ...values.execution,
            applicationDate:
              values.execution.applicationDate?.toISOString() || null,
            stayDate: values.execution.stayDate?.toISOString() || null,
            satisfactionDate:
              values.execution.satisfactionDate?.toISOString() || null,
          }
        : undefined,
      firstParty: values.firstParty
        ? formatPartyForSubmit(values.firstParty)
        : undefined,
      secondParty: values.secondParty
        ? formatPartyForSubmit(values.secondParty)
        : undefined,
      otherParty: values.otherParty?.map(formatPartyForSubmit),
    };
    onSubmit(formattedValues);
  }, [onSubmit]);

  const handleReset = useCallback(() => {
    form.resetFields();
    setShowOtherCourt(false);
  }, [form]);

  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={handleSubmit}
      initialValues={{ currentStage: "pre-filing", ...formattedInitialValues }}
      scrollToFirstError
      className="matter-form-responsive litigation-form">
      {matterData && <MatterContextCard matter={matterData} />}

      <CourtCard form={form} showOtherCourt={showOtherCourt} setShowOtherCourt={setShowOtherCourt} />
      <CaseCommencementCard form={form} showOtherMode={showOtherMode} setShowOtherMode={setShowOtherMode} />
      <PartiesCard />
      <ExecutionCard form={form} />
      <Card title="Legal Basis & Issues" className="mb-6">
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item name="applicableLaws" label="Applicable Laws">
              <Select mode="tags" placeholder="Enter applicable laws (press Enter to add)" style={{ width: "100%" }} tokenSeparators={[","]} />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="legalIssues" label="Legal Issues">
              <Select mode="tags" placeholder="Enter legal issues (press Enter to add)" style={{ width: "100%" }} tokenSeparators={[","]} />
            </Form.Item>
          </Col>
        </Row>
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item name="isLandmark" label="Landmark Case" valuePropName="checked">
              <Select placeholder="Is this a landmark case?">
                <Option value={true}>Yes</Option>
                <Option value={false}>No</Option>
              </Select>
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="citationReference" label="Citation Reference">
              <Input placeholder="e.g., (2024) LPELR-12345(CA)" />
            </Form.Item>
          </Col>
        </Row>
      </Card>

      <Card title="Hearing Information" className="mb-6">
        <Row gutter={16}>
          <Col xs={24} md={8}>
            <Form.Item name="nextHearingDate" label="Next Hearing Date">
              <DatePicker style={{ width: "100%" }} format={DATE_FORMAT} placeholder="Select next hearing date" />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item name="lastHearingDate" label="Last Hearing Date">
              <DatePicker style={{ width: "100%" }} format={DATE_FORMAT} placeholder="Select last hearing date" />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item name="totalHearings" label="Total Hearings">
              <InputNumber style={{ width: "100%" }} min={0} placeholder="Enter number of hearings" />
            </Form.Item>
          </Col>
        </Row>
      </Card>

      <Card title="Legal Precedents" className="mb-6">
        <Form.List name="precedents">
          {(fields, { add, remove }) => (
            <>
              {fields.map(({ key, name, ...restField }) => (
                <div key={key} className="mb-4 p-4 border border-gray-200 rounded">
                  <Row gutter={16} align="middle">
                    <Col xs={24} md={10}>
                      <Form.Item {...restField} name={[name, "caseName"]} label="Case Name" rules={[{ required: true, message: "Case name required" }]}>
                        <Input placeholder="e.g., Brown v. Board of Education" />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={10}>
                      <Form.Item {...restField} name={[name, "citation"]} label="Citation">
                        <Input placeholder="e.g., (2024) LPELR-12345(SC)" />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={4}>
                      <Button danger icon={<MinusCircleOutlined />} onClick={() => remove(name)} block>Remove</Button>
                    </Col>
                    <Col xs={24}>
                      <Form.Item {...restField} name={[name, "relevance"]} label="Relevance/Application">
                        <TextArea rows={2} placeholder="How does this precedent apply to the current case?" maxLength={500} showCount />
                      </Form.Item>
                    </Col>
                  </Row>
                </div>
              ))}
              <Form.Item>
                <Button type="dashed" onClick={() => add()} icon={<PlusOutlined />} block>Add Precedent</Button>
              </Form.Item>
            </>
          )}
        </Form.List>
      </Card>

      <div className="matter-form-actions mt-6 flex flex-wrap justify-end gap-2 sm:gap-4">
        <Button size="large" onClick={handleReset}>Reset</Button>
        <Button type="primary" size="large" htmlType="submit" loading={loading} icon={<SaveOutlined />}>
          {mode === "create" ? "Create Litigation Details" : "Update Litigation Details"}
        </Button>
      </div>
    </Form>
  );
};

export default memo(LitigationForm);

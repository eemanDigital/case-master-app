import { useEffect, useMemo, useCallback, memo } from "react";
import {
  Form,
  Input,
  Select,
  DatePicker,
  InputNumber,
  Button,
  Card,
  Row,
  Col,
  Divider,
  Descriptions,
  Tag,
  Space,
  Alert,
} from "antd";
import { SaveOutlined, UserOutlined, FileTextOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import {
  TRANSACTION_TYPES,
  COMPANY_TYPES,
  PAYMENT_STRUCTURES,
  CURRENCIES,
  NIGERIAN_STATES,
  getCorporateLocationDetails,
  getCorporateTransactionDescription,
  getCorporateTransactionSections,
  DATE_FORMAT,
} from "../../utils/corporateConstants";
import { MATTER_STATUS } from "../../utils/litigationConstants";

const { Option } = Select;
const { TextArea } = Input;

const toMoney = (amount, currency) => {
  if (amount === undefined || amount === null || amount === "") return undefined;
  return { amount, currency: currency || "NGN" };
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
        <Descriptions
          size="small"
          column={{ xs: 1, sm: 2, lg: 4 }}
          className="mt-2 matter-context-descriptions">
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

const CorporateForm = ({
  initialValues,
  onSubmit,
  loading = false,
  mode = "create",
  matterData = null,
}) => {
  const [form] = Form.useForm();
  const selectedTransactionType = Form.useWatch("transactionType", form);
  const showOtherTransactionType = ["other", "cac_filing"].includes(
    selectedTransactionType,
  );
  const transactionSections = getCorporateTransactionSections(
    selectedTransactionType,
  );
  const transactionDescription = getCorporateTransactionDescription(
    selectedTransactionType,
  );

  useEffect(() => {
    return () => {
      form.resetFields();
    };
  }, [form]);

  const formattedInitialValues = useMemo(() => {
    if (!initialValues) {
      return {
        dealValueCurrency: "NGN",
        issuedShareCapitalCurrency: "NGN",
        paidUpCapitalCurrency: "NGN",
        dueDiligenceRequired: true,
      };
    }
    return {
      ...initialValues,
      ...getCorporateLocationDetails(
        initialValues.incorporationJurisdiction,
        initialValues.registeredOfficeState,
      ),
      registrationDate: initialValues.registrationDate ? dayjs(initialValues.registrationDate) : null,
      expectedClosingDate: initialValues.expectedClosingDate ? dayjs(initialValues.expectedClosingDate) : null,
      actualClosingDate: initialValues.actualClosingDate ? dayjs(initialValues.actualClosingDate) : null,
      dueDiligenceRequired: initialValues.dueDiligence?.isRequired ?? true,
      dueDiligenceStartDate: initialValues.dueDiligence?.startDate ? dayjs(initialValues.dueDiligence.startDate) : null,
      dueDiligenceCompletionDate: initialValues.dueDiligence?.completionDate ? dayjs(initialValues.dueDiligence.completionDate) : null,
      dueDiligenceStatus: initialValues.dueDiligence?.status || "not-started",
      dueDiligenceScope: initialValues.dueDiligence?.scope,
      dealValueAmount: initialValues.dealValue?.amount,
      dealValueCurrency: initialValues.dealValue?.currency || "NGN",
      issuedShareCapitalAmount: initialValues.issuedShareCapital?.amount,
      issuedShareCapitalCurrency: initialValues.issuedShareCapital?.currency || "NGN",
      paidUpCapitalAmount: initialValues.paidUpCapital?.amount,
      paidUpCapitalCurrency: initialValues.paidUpCapital?.currency || "NGN",
      boardSize: initialValues.governanceStructure?.boardSize,
      boardMeetingFrequency: initialValues.governanceStructure?.boardMeetingFrequency,
      votingStructure: initialValues.governanceStructure?.votingStructure,
      specialRights: initialValues.governanceStructure?.specialRights,
      companySecretary: initialValues.governanceStructure?.companySecretary,
      governanceCode: initialValues.governanceStructure?.governanceCode,
    };
  }, [initialValues]);

  const handleSubmit = useCallback((values) => {
    const formattedValues = {
      transactionType: values.transactionType,
      otherTransactionType: showOtherTransactionType
        ? values.otherTransactionType
        : undefined,
      companyName: values.companyName,
      registrationNumber: values.registrationNumber,
      companyType: values.companyType,
      registrationDate: values.registrationDate ? values.registrationDate.toISOString() : null,
      incorporationJurisdiction: values.incorporationJurisdiction,
      registeredOfficeState: values.registeredOfficeState,
    };
    if (transactionSections.transactionTerms) {
      formattedValues.dealValue = toMoney(
        values.dealValueAmount,
        values.dealValueCurrency,
      );
      formattedValues.paymentStructure = values.paymentStructure;
      formattedValues.paymentTerms = values.paymentTerms;
      formattedValues.expectedClosingDate = values.expectedClosingDate
        ? values.expectedClosingDate.toISOString()
        : null;
      formattedValues.actualClosingDate = values.actualClosingDate
        ? values.actualClosingDate.toISOString()
        : null;
    }
    if (transactionSections.shareCapital) {
      formattedValues.issuedShareCapital = toMoney(
        values.issuedShareCapitalAmount,
        values.issuedShareCapitalCurrency,
      );
      formattedValues.paidUpCapital = toMoney(
        values.paidUpCapitalAmount,
        values.paidUpCapitalCurrency,
      );
    }
    if (transactionSections.dueDiligence) {
      formattedValues.dueDiligence = {
        isRequired: values.dueDiligenceRequired !== false,
        startDate: values.dueDiligenceStartDate ? values.dueDiligenceStartDate.toISOString() : null,
        completionDate: values.dueDiligenceCompletionDate ? values.dueDiligenceCompletionDate.toISOString() : null,
        status: values.dueDiligenceStatus || "not-started",
        scope: values.dueDiligenceScope,
      };
    }
    if (transactionSections.governance) {
      formattedValues.governanceStructure = {
        boardSize: values.boardSize,
        boardMeetingFrequency: values.boardMeetingFrequency,
        votingStructure: values.votingStructure,
        specialRights: values.specialRights,
        companySecretary: values.companySecretary,
        governanceCode: values.governanceCode,
      };
    }
    onSubmit(formattedValues);
  }, [onSubmit, showOtherTransactionType, transactionSections]);

  const handleTransactionTypeChange = useCallback((value) => {
    if (!["other", "cac_filing"].includes(value)) {
      form.setFieldValue("otherTransactionType", null);
    }
  }, [form]);

  const handleReset = useCallback(() => {
    form.resetFields();
  }, [form]);

  return (
    <Form id="corporate-form" form={form} layout="vertical" onFinish={handleSubmit} initialValues={formattedInitialValues} preserve={false} scrollToFirstError className="matter-form-responsive corporate-form">
      {matterData && <MatterContextCard matter={matterData} />}

      {/* TRANSACTION INFORMATION */}
      <Card title="Transaction Information" className="mb-6">
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item name="transactionType" label="Transaction Type" rules={[{ required: true, message: "Transaction type is required" }]}>
              <Select placeholder="Select transaction type" showSearch optionFilterProp="children" onChange={handleTransactionTypeChange} size="large">
                {TRANSACTION_TYPES.map((type) => (
                  <Option key={type.value} value={type.value}>
                    <span className="mr-2">{type.icon}</span>
                    {type.label}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>

          {showOtherTransactionType && (
            <Col xs={24} md={12}>
              <Form.Item
                name="otherTransactionType"
                label={
                  selectedTransactionType === "cac_filing"
                    ? "CAC Filing / Company Change"
                    : "Specify Other Transaction Type"
                }
                preserve={false}
                rules={[
                  {
                    required: true,
                    message: "Please specify the filing or transaction type",
                  },
                ]}>
                <Input
                  placeholder={
                    selectedTransactionType === "cac_filing"
                      ? "e.g., annual return or change of directors"
                      : "Enter transaction type"
                  }
                  maxLength={200}
                  size="large"
                />
              </Form.Item>
            </Col>
          )}
        </Row>
        {transactionDescription && (
          <Alert
            className="mt-2"
            type="info"
            showIcon
            message={transactionDescription}
          />
        )}
      </Card>

      {/* COMPANY INFORMATION */}
      <Card title="Company Information" className="mb-6">
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item
              name="companyName"
              label="Company Name"
              rules={[
                { required: true, message: "Company name is required" },
                { min: 2, max: 200, message: "Company name must be 2 to 200 characters" },
                {
                  validator: (_, value) =>
                    !value || value.trim()
                      ? Promise.resolve()
                      : Promise.reject(new Error("Company name cannot be blank")),
                },
              ]}>
              <Input placeholder="Enter registered or proposed name" maxLength={200} size="large" />
            </Form.Item>
          </Col>

          <Col xs={24} md={12}>
            <Form.Item
              name="registrationNumber"
              label="CAC Registration Number"
              rules={[{ max: 60, message: "Registration number cannot exceed 60 characters" }]}>
              <Input placeholder="RC, BN or other CAC number" maxLength={60} allowClear size="large" />
            </Form.Item>
          </Col>

          <Col xs={24} md={12}>
            <Form.Item name="companyType" label="Company Type">
              <Select
                placeholder="Select company type"
                showSearch
                optionFilterProp="children"
                size="large">
                {COMPANY_TYPES.map((type) => (
                  <Option key={type.value} value={type.value}>
                    {type.label}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>

          <Col xs={24} md={12}>
            <Form.Item name="registrationDate" label="Registration Date">
              <DatePicker
                style={{ width: "100%" }}
                format={DATE_FORMAT}
                placeholder="Select registration date"
                size="large"
              />
            </Form.Item>
          </Col>

          <Col xs={24} md={12}>
            <Form.Item
              name="incorporationJurisdiction"
              label="Country of Incorporation">
              <Input
                placeholder="e.g., Nigeria or Ghana"
                maxLength={100}
                size="large"
              />
            </Form.Item>
          </Col>

          <Col xs={24} md={12}>
            <Form.Item name="registeredOfficeState" label="Registered Office State / FCT">
              <Select
                placeholder="Select registered office location"
                showSearch
                optionFilterProp="children"
                allowClear
                size="large">
                {NIGERIAN_STATES.map((state) => (
                  <Option key={state.value} value={state.label}>
                    {state.label}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
        </Row>
        <Alert
          type="info"
          showIcon
          message="For Nigerian entities, record the CAC registration number and registered-office location. State is not the incorporation jurisdiction."
        />
      </Card>

      {(transactionSections.transactionTerms || transactionSections.shareCapital) && (
      <Card
        title={
          transactionSections.transactionTerms
            ? "Transaction and Financial Information"
            : "Share Capital"
        }
        className="mb-6">
        {transactionSections.transactionTerms && (
        <>
        <Divider orientation="left" plain>
          Deal Value
        </Divider>
        <Row gutter={16}>
          <Col xs={24} md={16}>
            <Form.Item name="dealValueAmount" label="Amount">
              <InputNumber
                style={{ width: "100%" }}
                min={0}
                formatter={(value) =>
                  `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                }
                parser={(value) => (value || "").replace(/,/g, "")}
                placeholder="0.00"
                size="large"
              />
            </Form.Item>
          </Col>

          <Col xs={24} md={8}>
            <Form.Item name="dealValueCurrency" label="Currency">
              <Select size="large">
                {CURRENCIES.map((curr) => (
                  <Option key={curr.value} value={curr.value}>
                    {curr.symbol} {curr.value}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
        </Row>
        </>
        )}

        {transactionSections.shareCapital && (
        <>
        <Divider orientation="left" plain>
          Issued Share Capital
        </Divider>
        <Row gutter={16}>
          <Col xs={24} md={16}>
            <Form.Item name="issuedShareCapitalAmount" label="Amount">
              <InputNumber
                style={{ width: "100%" }}
                min={0}
                formatter={(value) =>
                  `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                }
                parser={(value) => (value || "").replace(/,/g, "")}
                placeholder="0.00"
                size="large"
              />
            </Form.Item>
          </Col>

          <Col xs={24} md={8}>
            <Form.Item name="issuedShareCapitalCurrency" label="Currency">
              <Select size="large">
                {CURRENCIES.map((curr) => (
                  <Option key={curr.value} value={curr.value}>
                    {curr.symbol} {curr.value}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left" plain>
          Paid-Up Capital
        </Divider>
        <Row gutter={16}>
          <Col xs={24} md={16}>
            <Form.Item name="paidUpCapitalAmount" label="Amount">
              <InputNumber
                style={{ width: "100%" }}
                min={0}
                formatter={(value) =>
                  `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                }
                parser={(value) => (value || "").replace(/,/g, "")}
                placeholder="0.00"
                size="large"
              />
            </Form.Item>
          </Col>

          <Col xs={24} md={8}>
            <Form.Item name="paidUpCapitalCurrency" label="Currency">
              <Select size="large">
                {CURRENCIES.map((curr) => (
                  <Option key={curr.value} value={curr.value}>
                    {curr.symbol} {curr.value}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
        </Row>
        </>
        )}

        {transactionSections.transactionTerms && (
        <>
        <Divider orientation="left" plain>
          Payment Details
        </Divider>
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item name="paymentStructure" label="Payment Structure">
              <Select placeholder="Select payment structure" size="large">
                {PAYMENT_STRUCTURES.map((structure) => (
                  <Option key={structure.value} value={structure.value}>
                    <span className="mr-2">{structure.icon}</span>
                    {structure.label}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col xs={24}>
            <Form.Item name="paymentTerms" label="Payment Terms">
              <TextArea
                rows={3}
                placeholder="Describe payment terms and conditions..."
                maxLength={2000}
                showCount
              />
            </Form.Item>
          </Col>
        </Row>
        </>
        )}
      </Card>
      )}

      {/* TIMELINE */}
      {transactionSections.transactionTerms && (
      <Card title="Transaction Timeline" className="mb-6">
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item name="expectedClosingDate" label="Expected Closing Date">
              <DatePicker
                style={{ width: "100%" }}
                format={DATE_FORMAT}
                placeholder="Select expected closing date"
                size="large"
              />
            </Form.Item>
          </Col>

          <Col xs={24} md={12}>
            <Form.Item name="actualClosingDate" label="Actual Closing Date">
              <DatePicker
                style={{ width: "100%" }}
                format={DATE_FORMAT}
                placeholder="Select actual closing date"
                size="large"
              />
            </Form.Item>
          </Col>
        </Row>
      </Card>
      )}

      {/* DUE DILIGENCE (Optional) */}
      {transactionSections.dueDiligence && (
      <Card title="Due Diligence (Optional)" className="mb-6">
        <Row gutter={16}>
          <Col xs={24} md={8}>
            <Form.Item
              name="dueDiligenceRequired"
              label="Due Diligence Required"
              initialValue={true}>
              <Select size="large">
                <Option value={true}>Yes</Option>
                <Option value={false}>No</Option>
              </Select>
            </Form.Item>
          </Col>

          <Col xs={24} md={8}>
            <Form.Item name="dueDiligenceStartDate" label="Start Date">
              <DatePicker
                style={{ width: "100%" }}
                format={DATE_FORMAT}
                size="large"
              />
            </Form.Item>
          </Col>

          <Col xs={24} md={8}>
            <Form.Item
              name="dueDiligenceCompletionDate"
              label="Completion Date">
              <DatePicker
                style={{ width: "100%" }}
                format={DATE_FORMAT}
                size="large"
              />
            </Form.Item>
          </Col>

          <Col xs={24}>
            <Form.Item name="dueDiligenceScope" label="Due Diligence Scope">
              <TextArea
                rows={3}
                placeholder="Describe the scope of due diligence..."
                maxLength={2000}
                showCount
              />
            </Form.Item>
          </Col>
        </Row>
      </Card>
      )}

      {/* GOVERNANCE (Optional) */}
      {transactionSections.governance && (
      <Card title="Governance Structure (Optional)" className="mb-6">
        <Alert
          type="info"
          showIcon
          className="mb-4"
          message="Record governance requirements applicable to this entity and sector; do not assume every company follows the same code."
        />
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item name="boardSize" label="Board Size">
              <InputNumber
                style={{ width: "100%" }}
                min={1}
                placeholder="Number of board members"
                size="large"
              />
            </Form.Item>
          </Col>

          <Col xs={24} md={12}>
            <Form.Item
              name="boardMeetingFrequency"
              label="Board Meeting Frequency">
              <Input placeholder="e.g., Quarterly, Monthly" size="large" />
            </Form.Item>
          </Col>

          <Col xs={24} md={12}>
            <Form.Item name="votingStructure" label="Voting Structure">
              <Input
                placeholder="e.g., Simple Majority, 2/3 Majority"
                size="large"
              />
            </Form.Item>
          </Col>

          <Col xs={24} md={12}>
            <Form.Item name="companySecretary" label="Company Secretary (if applicable)">
              <Input maxLength={200} placeholder="Enter name" size="large" />
            </Form.Item>
          </Col>

          <Col xs={24} md={12}>
            <Form.Item name="governanceCode" label="Applicable Governance Code">
              <Input
                maxLength={200}
                placeholder="e.g., NCCG 2018 or sector-specific code"
                size="large"
              />
            </Form.Item>
          </Col>

          <Col xs={24}>
            <Form.Item name="specialRights" label="Special Rights">
              <TextArea
                rows={3}
                placeholder="Describe any special voting rights or provisions..."
                maxLength={2000}
                showCount
              />
            </Form.Item>
          </Col>
        </Row>
      </Card>
      )}

      {/* FORM ACTIONS */}
      <div className="matter-form-actions mt-6 flex flex-wrap justify-end gap-2 sm:gap-4">
        <Button size="large" onClick={handleReset}>Reset</Button>
        <Button type="primary" size="large" htmlType="submit" loading={loading} icon={<SaveOutlined />}>
          {mode === "create" ? "Create Corporate Details" : "Update Corporate Details"}
        </Button>
      </div>
    </Form>
  );
};

export default memo(CorporateForm);

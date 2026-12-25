import { useEffect, useMemo, useRef, useState } from "react";
import PropTypes from "prop-types";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import dayjs from "dayjs";
import {
  Alert,
  AutoComplete,
  Button,
  Card,
  DatePicker,
  Descriptions,
  Empty,
  Form,
  Input,
  Modal,
  Row,
  Col,
  Select,
  Space,
  Spin,
  Table,
  Tag,
  Typography,
  message,
} from "antd";
import {
  BankOutlined,
  EditOutlined,
  PlusOutlined,
  ReconciliationOutlined,
} from "@ant-design/icons";
import {
  createMatter,
  getMatter,
  getMatters,
  updateMatter,
} from "../../redux/features/matter/matterSlice";
import useUserSelectOptions from "../../hooks/useUserSelectOptions";
import HearingTimeline from "../../components/litigation/HearingTimeline";

const { Text, Title } = Typography;
const { TextArea } = Input;

const BASE_PATH = "/dashboard/matters/lower-court";
const EMPTY_DETAIL = {};

const COURT_TYPES = [
  { value: "magistrate", label: "Magistrate Court" },
  { value: "area", label: "Area Court" },
  { value: "upper-area", label: "Upper Area Court" },
  { value: "customary", label: "Customary Court" },
  { value: "small-claims", label: "Small Claims Court" },
  { value: "district", label: "District Court" },
  { value: "other", label: "Other court or tribunal" },
];

const CASE_TYPES = [
  "Debt recovery",
  "Tenancy and rent",
  "Land or customary land dispute",
  "Contract or commercial claim",
  "Small claims",
  "Family or customary matter",
  "Minor criminal matter",
  "Bail application",
  "Other",
].map((value) => ({ value, label: value }));

const CASE_CATEGORIES = [
  { value: "civil", label: "Civil" },
  { value: "criminal", label: "Criminal" },
  { value: "other", label: "Other" },
];

const CASE_STAGES = [
  { value: "filed", label: "Filed" },
  { value: "service", label: "Service" },
  { value: "pleadings", label: "Pleadings" },
  { value: "mention", label: "Mention" },
  { value: "pre-trial", label: "Pre-trial" },
  { value: "hearing", label: "Hearing" },
  { value: "ruling", label: "Ruling" },
  { value: "judgment", label: "Judgment" },
  { value: "appeal", label: "Appeal" },
  { value: "enforcement", label: "Enforcement" },
  { value: "other", label: "Other" },
];

const MATTER_STATUSES = [
  { value: "active", label: "Active" },
  { value: "pending", label: "Pending" },
  { value: "on-hold", label: "On hold" },
  { value: "completed", label: "Completed" },
  { value: "closed", label: "Closed" },
  { value: "archived", label: "Archived" },
  { value: "settled", label: "Settled" },
  { value: "withdrawn", label: "Withdrawn" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" },
];

const titleCase = (value) =>
  String(value || "")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());

const displayClientName = (matter) =>
  matter.client
    ? matter.client.companyName ||
      matter.client.clientDetails?.company ||
      `${matter.client.firstName || ""} ${matter.client.lastName || ""}`.trim()
    : matter.lowerCourtCase?.clientContact?.name || "—";

const getMatterFromResponse = (response) =>
  response?.data?.matter || response?.data || response;

const compactObject = (value) =>
  Object.fromEntries(
    Object.entries(value).filter(
      ([, entry]) => entry !== undefined && entry !== null && entry !== "",
    ),
  );

const LowerCourtCaseForm = ({
  matter,
  editing,
  loading,
  onCancel,
  onSubmit,
}) => {
  const [form] = Form.useForm();
  const { data: clients, loading: clientsLoading } = useUserSelectOptions({
    type: "clients",
    includeInactive: false,
    autoFetch: true,
  });
  const detail = matter?.lowerCourtCase || EMPTY_DETAIL;

  useEffect(() => {
    if (editing && !matter) return;
    form.setFieldsValue({
      title: matter?.title,
      description: matter?.description,
      status: matter?.status || "active",
      client: matter?.client?._id || matter?.client || undefined,
      courtType: detail.courtType || "magistrate",
      courtName: detail.courtName,
      state: detail.state,
      lga: detail.lga,
      division: detail.division,
      courtRoom: detail.courtRoom,
      suitNumber: detail.suitNumber,
      caseCategory: detail.caseCategory || "civil",
      caseType: detail.caseType,
      initiatingParty: detail.initiatingParty,
      respondingParty: detail.respondingParty,
      clientContactName: detail.clientContact?.name,
      clientContactPhone: detail.clientContact?.phone,
      clientContactEmail: detail.clientContact?.email,
      presidingOfficer: detail.presidingOfficer,
      caseStage: detail.caseStage || "filed",
      nextHearingDate: detail.nextHearingDate
        ? dayjs(detail.nextHearingDate)
        : undefined,
      nextHearingPurpose: detail.nextHearingPurpose,
      notes: detail.notes,
    });
  }, [detail, editing, form, matter]);

  const handleFinish = (values) => {
    const clientContact = compactObject({
      name: values.clientContactName?.trim(),
      phone: values.clientContactPhone?.trim(),
      email: values.clientContactEmail?.trim(),
    });
    const optionalText = (value) =>
      value?.trim() || (editing ? null : undefined);

    onSubmit({
      title: values.title.trim(),
      description: values.description.trim(),
      status: values.status,
      ...(editing ? {} : { matterType: "lower_court" }),
      natureOfMatter: "other",
      category:
        values.caseCategory === "civil" || values.caseCategory === "criminal"
          ? values.caseCategory
          : "n/a",
      client: values.client || (editing ? null : undefined),
      detailData: {
        courtType: values.courtType,
        courtName: values.courtName.trim(),
        state: optionalText(values.state),
        lga: optionalText(values.lga),
        division: optionalText(values.division),
        courtRoom: optionalText(values.courtRoom),
        suitNumber: optionalText(values.suitNumber),
        caseCategory: values.caseCategory,
        caseType: values.caseType.trim(),
        initiatingParty: optionalText(values.initiatingParty),
        respondingParty: optionalText(values.respondingParty),
        clientContact:
          Object.keys(clientContact).length > 0
            ? clientContact
            : editing
              ? null
              : undefined,
        presidingOfficer: optionalText(values.presidingOfficer),
        caseStage: values.caseStage,
        nextHearingDate:
          values.nextHearingDate?.toISOString() || (editing ? null : undefined),
        nextHearingPurpose: optionalText(values.nextHearingPurpose),
        notes: optionalText(values.notes),
      },
    });
  };

  return (
    <Form
      form={form}
      layout="vertical"
      initialValues={{ status: "active", courtType: "magistrate", caseCategory: "civil", caseStage: "filed" }}
      onFinish={handleFinish}>
      <Alert
        className="mb-4"
        type="info"
        showIcon
        message="For Magistrate, Area, Upper Area, Customary, Small Claims and similar small matters."
        description="A registered client or party is optional. If none is registered, provide an alternative contact instead."
      />

      <Row gutter={16}>
        <Col xs={24} md={12}>
          <Form.Item
            name="title"
            label="Case title"
            rules={[{ required: true, message: "Enter a case title" }, { max: 500 }]}>
            <Input placeholder="e.g. Adebayo v. Okafor" />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item name="status" label="Matter status" rules={[{ required: true }]}>
            <Select options={MATTER_STATUSES} />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item
            name="description"
            label="Brief description"
            rules={[{ required: true, message: "Enter a brief description" }, { max: 5000 }]}>
            <TextArea rows={2} placeholder="What is the firm handling in this matter?" />
          </Form.Item>
        </Col>
      </Row>

      <Title level={5}>Court and case</Title>
      <Row gutter={16}>
        <Col xs={24} md={8}>
          <Form.Item name="courtType" label="Court type" rules={[{ required: true }]}>
            <Select options={COURT_TYPES} />
          </Form.Item>
        </Col>
        <Col xs={24} md={16}>
          <Form.Item
            name="courtName"
            label="Court name"
            rules={[{ required: true, message: "Enter the court name" }, { max: 200 }]}>
            <Input placeholder="e.g. Ikeja Magistrates' Court" />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item name="state" label="State">
            <Input placeholder="State" />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item name="lga" label="LGA">
            <Input placeholder="Local Government Area" />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item name="division" label="Judicial division">
            <Input placeholder="Division (if applicable)" />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item name="courtRoom" label="Courtroom">
            <Input />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item name="suitNumber" label="Court suit / charge number">
            <Input placeholder="Enter when assigned" />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item name="caseCategory" label="Case category" rules={[{ required: true }]}>
            <Select options={CASE_CATEGORIES} />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item name="caseType" label="Case type" rules={[{ required: true, message: "Select or enter a case type" }]}>
            <AutoComplete
              options={CASE_TYPES}
              placeholder="Choose or type a case type"
              filterOption={(input, option) =>
                option.value.toLowerCase().includes(input.toLowerCase())
              }>
              <Input />
            </AutoComplete>
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item name="caseStage" label="Current stage" rules={[{ required: true }]}>
            <Select options={CASE_STAGES} />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item name="initiatingParty" label="Claimant / applicant / complainant">
            <Input />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item name="respondingParty" label="Defendant / respondent">
            <Input />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item name="presidingOfficer" label="Presiding judicial officer">
            <Input placeholder="Magistrate or Judge (if known)" />
          </Form.Item>
        </Col>
      </Row>

      <Title level={5}>Client or party contact (optional)</Title>
      <Row gutter={16}>
        <Col span={24}>
          <Form.Item name="client" label="Registered client or party">
            <Select
              allowClear
              showSearch
              loading={clientsLoading}
              options={clients}
              optionFilterProp="label"
              placeholder="Select a registered client or party"
            />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item name="clientContactName" label="Additional contact name">
            <Input />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item name="clientContactPhone" label="Additional contact phone">
            <Input />
          </Form.Item>
        </Col>
        <Col xs={24} md={8}>
          <Form.Item
            name="clientContactEmail"
            label="Additional contact email"
            rules={[{ type: "email", message: "Enter a valid email address" }]}>
            <Input />
          </Form.Item>
        </Col>
      </Row>

      <Title level={5}>Next hearing and notes</Title>
      <Row gutter={16}>
        <Col xs={24} md={8}>
          <Form.Item name="nextHearingDate" label="Next hearing date">
            <DatePicker className="w-full" />
          </Form.Item>
        </Col>
        <Col xs={24} md={16}>
          <Form.Item name="nextHearingPurpose" label="Next hearing purpose">
            <Input placeholder="e.g. Mention, hearing, ruling" />
          </Form.Item>
        </Col>
        <Col span={24}>
          <Form.Item name="notes" label="Internal notes" rules={[{ max: 5000 }]}>
            <TextArea rows={3} />
          </Form.Item>
        </Col>
      </Row>

      <div className="flex justify-end gap-2">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="primary" htmlType="submit" loading={loading}>
          {editing ? "Save changes" : "Create matter"}
        </Button>
      </div>
    </Form>
  );
};

LowerCourtCaseForm.propTypes = {
  matter: PropTypes.shape({
    title: PropTypes.string,
    description: PropTypes.string,
    status: PropTypes.string,
    client: PropTypes.oneOfType([
      PropTypes.string,
      PropTypes.shape({ _id: PropTypes.string }),
    ]),
    lowerCourtCase: PropTypes.shape({
      courtType: PropTypes.string,
      courtName: PropTypes.string,
      state: PropTypes.string,
      lga: PropTypes.string,
      division: PropTypes.string,
      courtRoom: PropTypes.string,
      suitNumber: PropTypes.string,
      caseCategory: PropTypes.string,
      caseType: PropTypes.string,
      initiatingParty: PropTypes.string,
      respondingParty: PropTypes.string,
      clientContact: PropTypes.shape({
        name: PropTypes.string,
        phone: PropTypes.string,
        email: PropTypes.string,
      }),
      presidingOfficer: PropTypes.string,
      caseStage: PropTypes.string,
      nextHearingDate: PropTypes.oneOfType([
        PropTypes.string,
        PropTypes.instanceOf(Date),
      ]),
      nextHearingPurpose: PropTypes.string,
      notes: PropTypes.string,
    }),
  }),
  editing: PropTypes.bool.isRequired,
  loading: PropTypes.bool.isRequired,
  onCancel: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
};

const LowerCourtCases = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { caseId } = useParams();
  const { user } = useSelector((state) => state.auth);
  const { matters, currentMatter, isLoading } = useSelector((state) => state.matter);
  const [saving, setSaving] = useState(false);
  const requestedCaseRef = useRef(null);

  const isCreate = location.pathname.endsWith("/create");
  const isEdit = location.pathname.endsWith("/edit");
  const activeMatter = useMemo(
    () => {
      const match =
        matters.find((matter) => matter._id === caseId) ||
        (currentMatter?._id === caseId ? currentMatter : null);
      return match?.matterType === "lower_court" ? match : null;
    },
    [caseId, currentMatter, matters],
  );
  const isModalOpen = isCreate || Boolean(caseId);
  const showCaseForm =
    isCreate || (isEdit && Boolean(activeMatter?.lowerCourtCase));

  useEffect(() => {
    dispatch(
      getMatters({
        matterType: "lower_court",
        populate: "details",
        limit: 100,
      }),
    );
  }, [dispatch]);

  useEffect(() => {
    if (!caseId || isCreate) {
      requestedCaseRef.current = null;
      return;
    }
    if (activeMatter?.lowerCourtCase || requestedCaseRef.current === caseId) {
      return;
    }
    requestedCaseRef.current = caseId;
    dispatch(getMatter(caseId));
  }, [activeMatter?.lowerCourtCase, caseId, dispatch, isCreate]);

  const closeModal = () => navigate(BASE_PATH);

  const handleSubmit = async (values) => {
    setSaving(true);
    try {
      if (isEdit && activeMatter) {
        await dispatch(
          updateMatter({ matterId: activeMatter._id, matterData: values }),
        ).unwrap();
        message.success("Small matter updated");
        await dispatch(
          getMatters({ matterType: "lower_court", populate: "details", limit: 100 }),
        );
        closeModal();
      } else {
        const response = await dispatch(
          createMatter({
            ...values,
            accountOfficer: user?._id ? [user._id] : [],
            dateOpened: new Date().toISOString(),
            priority: "medium",
            currency: "NGN",
            billingType: "hourly",
          }),
        ).unwrap();
        const createdMatter = getMatterFromResponse(response);
        message.success("Small matter created");
        await dispatch(
          getMatters({ matterType: "lower_court", populate: "details", limit: 100 }),
        );
        navigate(`${BASE_PATH}/${createdMatter._id}`);
      }
    } catch (error) {
      message.error(
        error?.message || error?.data?.message || "Unable to save this case",
      );
    } finally {
      setSaving(false);
    }
  };

  const cases = useMemo(
    () => matters.filter((matter) => matter.matterType === "lower_court"),
    [matters],
  );

  const columns = [
    {
      title: "Case",
      key: "case",
      render: (_, matter) => (
        <Space direction="vertical" size={0}>
          <Text strong>{matter.title}</Text>
          <Text type="secondary">{matter.matterNumber}</Text>
        </Space>
      ),
    },
    {
      title: "Court",
      key: "court",
      render: (_, matter) => (
        <Space direction="vertical" size={0}>
          <Text>{matter.lowerCourtCase?.courtName || "—"}</Text>
          <Text type="secondary">
            {COURT_TYPES.find(
              (court) => court.value === matter.lowerCourtCase?.courtType,
            )?.label || ""}
          </Text>
        </Space>
      ),
    },
    {
      title: "Suit / charge no.",
      dataIndex: ["lowerCourtCase", "suitNumber"],
      key: "suitNumber",
      render: (value) => value || "—",
    },
    {
      title: "Client / contact",
      key: "client",
      render: (_, matter) => displayClientName(matter),
    },
    {
      title: "Stage",
      key: "stage",
      render: (_, matter) => (
        <Tag color="blue">{titleCase(matter.lowerCourtCase?.caseStage) || "Filed"}</Tag>
      ),
    },
    {
      title: "Next hearing",
      key: "hearing",
      render: (_, matter) =>
        matter.lowerCourtCase?.nextHearingDate
          ? dayjs(matter.lowerCourtCase.nextHearingDate).format("D MMM YYYY")
          : "—",
    },
  ];

  const clientName = activeMatter ? displayClientName(activeMatter) : "—";
  const courtTypeLabel = COURT_TYPES.find(
    (court) => court.value === activeMatter?.lowerCourtCase?.courtType,
  )?.label;

  return (
    <div className="p-4 md:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <Space align="center">
            <BankOutlined className="text-xl text-blue-700" />
            <Title level={2} className="!mb-0">
              Small Matters
            </Title>
          </Space>
          <Text type="secondary">
            Track Magistrate, Area, Upper Area, Customary, Small Claims and other lower-court matters separately from major litigation.
          </Text>
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => navigate(`${BASE_PATH}/create`)}>
          Add small matter
        </Button>
      </div>

      <Card>
        <Spin spinning={isLoading && cases.length === 0}>
          {cases.length === 0 && !isLoading ? (
            <Empty
              image={<ReconciliationOutlined className="text-4xl text-slate-300" />}
              description="No small matters have been added"
            >
              <Button type="primary" onClick={() => navigate(`${BASE_PATH}/create`)}>
                Add first matter
              </Button>
            </Empty>
          ) : (
            <Table
              rowKey="_id"
              columns={columns}
              dataSource={cases}
              pagination={{ pageSize: 10, showSizeChanger: true }}
              scroll={{ x: 850 }}
              onRow={(matter) => ({
                onClick: () => navigate(`${BASE_PATH}/${matter._id}`),
                className: "cursor-pointer",
              })}
            />
          )}
        </Spin>
      </Card>

      <Modal
        title={
          isCreate
            ? "Add small matter"
            : isEdit
              ? "Edit small matter"
              : activeMatter?.title || "Small matter"
        }
        open={isModalOpen}
        onCancel={closeModal}
        footer={null}
        width={900}
        destroyOnClose>
        {showCaseForm ? (
          <LowerCourtCaseForm
            key={isCreate ? "create" : activeMatter?._id}
            matter={activeMatter}
            editing={isEdit}
            loading={saving}
            onCancel={closeModal}
            onSubmit={handleSubmit}
          />
        ) : activeMatter?.lowerCourtCase ? (
          <div>
            <Descriptions bordered size="small" column={{ xs: 1, sm: 2 }}>
              <Descriptions.Item label="Matter number">
                {activeMatter.matterNumber}
              </Descriptions.Item>
              <Descriptions.Item label="Status">
                <Tag>{titleCase(activeMatter.status)}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Court">
                {activeMatter.lowerCourtCase?.courtName || "—"}
                {courtTypeLabel ? ` (${courtTypeLabel})` : ""}
              </Descriptions.Item>
              <Descriptions.Item label="Suit / charge number">
                {activeMatter.lowerCourtCase?.suitNumber || "Not assigned"}
              </Descriptions.Item>
              <Descriptions.Item label="Jurisdiction">
                {[
                  activeMatter.lowerCourtCase?.division,
                  activeMatter.lowerCourtCase?.lga,
                  activeMatter.lowerCourtCase?.state,
                ]
                  .filter(Boolean)
                  .join(", ") || "—"}
              </Descriptions.Item>
              <Descriptions.Item label="Case type">
                {activeMatter.lowerCourtCase?.caseType || "—"}
              </Descriptions.Item>
              <Descriptions.Item label="Parties">
                {[
                  activeMatter.lowerCourtCase?.initiatingParty,
                  activeMatter.lowerCourtCase?.respondingParty,
                ]
                  .filter(Boolean)
                  .join(" v. ") || "—"}
              </Descriptions.Item>
              <Descriptions.Item label="Stage">
                {titleCase(activeMatter.lowerCourtCase?.caseStage) || "Filed"}
              </Descriptions.Item>
              <Descriptions.Item label="Client / contact">
                {clientName}
                {activeMatter.lowerCourtCase?.clientContact?.phone
                  ? ` · ${activeMatter.lowerCourtCase.clientContact.phone}`
                  : ""}
              </Descriptions.Item>
              <Descriptions.Item label="Next hearing">
                {activeMatter.lowerCourtCase?.nextHearingDate
                  ? dayjs(activeMatter.lowerCourtCase.nextHearingDate).format("D MMM YYYY")
                  : "Not set"}
                {activeMatter.lowerCourtCase?.nextHearingPurpose
                  ? ` · ${activeMatter.lowerCourtCase.nextHearingPurpose}`
                  : ""}
              </Descriptions.Item>
              <Descriptions.Item label="Description" span={2}>
                {activeMatter.description}
              </Descriptions.Item>
              {activeMatter.lowerCourtCase?.notes && (
                <Descriptions.Item label="Internal notes" span={2}>
                  {activeMatter.lowerCourtCase.notes}
                </Descriptions.Item>
              )}
            </Descriptions>
            <div className="mt-6">
              <Title level={5} className="!mb-3">
                Hearing schedule and reports
              </Title>
              <HearingTimeline
                matterId={activeMatter._id}
                hearings={activeMatter.lowerCourtCase?.hearings || []}
                matterDetails={activeMatter.lowerCourtCase}
              />
            </div>
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              <Button onClick={closeModal}>Close</Button>
              <Button
                icon={<ReconciliationOutlined />}
                onClick={() => navigate(`/dashboard/matters/${activeMatter._id}`)}>
                Open shared Matter workspace
              </Button>
              <Button
                type="primary"
                icon={<EditOutlined />}
                onClick={() => navigate(`${BASE_PATH}/${activeMatter._id}/edit`)}>
                Edit case
              </Button>
            </div>
          </div>
        ) : (
          <div className="py-8 text-center">
            {isLoading ? (
              <Spin />
            ) : (
              <Empty description="Case details could not be loaded" />
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default LowerCourtCases;

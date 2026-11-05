import { useEffect, useState } from "react";
import {
  Button,
  Card,
  Descriptions,
  Modal,
  Space,
  Spin,
  Tag,
  Typography,
} from "antd";
import {
  ArrowLeftOutlined,
  EditOutlined,
  FolderOpenOutlined,
  PrinterOutlined,
} from "@ant-design/icons";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import dayjs from "dayjs";
import { fetchGeneralDetails } from "../../redux/features/general/generalSlice";
import MatterContextCard from "../../components/common/MatterContextCard";
import GeneralForm from "./GeneralForm";

const GeneralDetails = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { matterId } = useParams();
  const { selectedDetails, detailsLoading, error } = useSelector(
    (state) => state.general,
  );
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (matterId) dispatch(fetchGeneralDetails(matterId));
  }, [dispatch, matterId]);

  const details = selectedDetails?.generalDetail || selectedDetails;
  const matter =
    typeof details?.matterId === "object" ? details.matterId : undefined;

  const handleEditSuccess = () => {
    setIsEditing(false);
    dispatch(fetchGeneralDetails(matterId));
  };

  if (detailsLoading || !details) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        {detailsLoading ? (
          <Spin size="large" />
        ) : (
          <Card className="text-center">
            <Typography.Title level={4}>Unable to load general matter</Typography.Title>
            <Typography.Text type="secondary">
              {error || "The requested matter could not be found."}
            </Typography.Text>
            <Button onClick={() => navigate("/dashboard/matters/general")}>
              Back to general matters
            </Button>
          </Card>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Button
              type="link"
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate("/dashboard/matters/general")}
              className="mb-2 px-0">
              General matters
            </Button>
            <Typography.Title level={3} className="!mb-1">
              {matter?.title || "General matter"}
            </Typography.Title>
            <Space wrap>
              <Typography.Text type="secondary">
                {matter?.matterNumber || "Matter number unavailable"}
              </Typography.Text>
              <Tag color={matter?.status === "active" ? "green" : "default"}>
                {matter?.status || "Unknown status"}
              </Tag>
            </Space>
          </div>
          <Space>
            <Button
              icon={<FolderOpenOutlined />}
              onClick={() => navigate(`/dashboard/matters/${matterId}`)}>
              Open matter record
            </Button>
            <Button icon={<PrinterOutlined />} onClick={() => window.print()}>
              Print
            </Button>
            <Button
              type="primary"
              icon={<EditOutlined />}
              onClick={() => setIsEditing(true)}>
              Edit work type
            </Button>
          </Space>
        </div>

        <MatterContextCard matter={matter} />

        <Card title="General work" bordered={false} className="mb-5 rounded-xl shadow-sm">
          <Descriptions column={{ xs: 1, sm: 2 }} bordered size="middle">
            <Descriptions.Item label="Work type">
              {details.serviceType}
            </Descriptions.Item>
            <Descriptions.Item label="Date opened">
              {matter?.dateOpened
                ? dayjs(matter.dateOpened).format("DD MMM YYYY")
                : "Not recorded"}
            </Descriptions.Item>
            <Descriptions.Item label="Expected closure">
              {matter?.expectedClosureDate
                ? dayjs(matter.expectedClosureDate).format("DD MMM YYYY")
                : "Not set"}
            </Descriptions.Item>
            <Descriptions.Item label="Priority">
              {matter?.priority || "Not set"}
            </Descriptions.Item>
          </Descriptions>
          {matter?.description && (
            <div className="mt-5">
              <Typography.Text strong>Instruction summary</Typography.Text>
              <Typography.Paragraph className="mt-2 whitespace-pre-wrap">
                {matter.description}
              </Typography.Paragraph>
            </div>
          )}
        </Card>

        <Modal
          title="Edit work type"
          open={isEditing}
          onCancel={() => setIsEditing(false)}
          footer={null}
          destroyOnClose>
          <GeneralForm
            generalDetails={details}
            onCancel={() => setIsEditing(false)}
            onSuccess={handleEditSuccess}
          />
        </Modal>
      </div>
    </div>
  );
};

export default GeneralDetails;

import { useEffect } from "react";
import { Alert, Button, Card, Space, Spin, Typography } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { getMatter } from "../../redux/features/matter/matterSlice";
import MatterContextCard from "../../components/common/MatterContextCard";
import GeneralForm from "./GeneralForm";

const CreateGeneral = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { matterId } = useParams();
  const {
    currentMatter,
    isLoading,
    isError,
    message: matterError,
  } = useSelector((state) => state.matter);

  useEffect(() => {
    if (!matterId) {
      const returnPath = "/dashboard/matters/general/:matterId/create";
      navigate(
        `/dashboard/matters/create?type=general&returnTo=${encodeURIComponent(returnPath)}`,
      );
      return;
    }
    dispatch(getMatter(matterId));
  }, [dispatch, matterId, navigate]);

  const handleCancel = () => navigate("/dashboard/matters/general");
  const handleSuccess = () =>
    navigate(`/dashboard/matters/general/${matterId}/details`);

  const hasRequestedMatter = currentMatter?._id === matterId;

  if (!matterId || isLoading || (!hasRequestedMatter && !isError)) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }

  if (isError && !hasRequestedMatter) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <Alert
          type="error"
          showIcon
          message="Unable to load the matter"
          description={matterError || "The matter could not be found."}
          action={
            <Space>
              <Button onClick={handleCancel}>Back</Button>
              <Button type="primary" onClick={() => dispatch(getMatter(matterId))}>
                Retry
              </Button>
            </Space>
          }
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6">
      <div className="mx-auto max-w-4xl">
        <Button
          type="link"
          icon={<ArrowLeftOutlined />}
          onClick={handleCancel}
          className="mb-3 px-0">
          General matters
        </Button>
        <Typography.Title level={3}>Set up general matter</Typography.Title>
        <MatterContextCard matter={currentMatter} />
        <Card bordered={false} className="rounded-xl shadow-sm">
          <GeneralForm
            matterId={matterId}
            onCancel={handleCancel}
            onSuccess={handleSuccess}
          />
        </Card>
      </div>
    </div>
  );
};

export default CreateGeneral;

/* eslint-disable react/prop-types */
import { useEffect } from "react";
import {
  Alert,
  AutoComplete,
  Button,
  Card,
  Form,
  Space,
  Typography,
  message,
} from "antd";
import { useDispatch, useSelector } from "react-redux";
import {
  createGeneralDetails,
  updateGeneralDetails,
} from "../../redux/features/general/generalSlice";
import { GENERAL_WORK_TYPE_SUGGESTIONS } from "../../utils/generalConstants";

const { Text } = Typography;

const GeneralForm = ({ matterId: matterIdProp, generalDetails, onCancel, onSuccess }) => {
  const [form] = Form.useForm();
  const dispatch = useDispatch();
  const actionLoading = useSelector((state) => state.general.actionLoading);
  const matterId =
    matterIdProp ||
    (typeof generalDetails?.matterId === "object"
      ? generalDetails.matterId?._id
      : generalDetails?.matterId) ||
    generalDetails?._id;

  useEffect(() => {
    if (generalDetails) {
      form.setFieldsValue({ serviceType: generalDetails.serviceType || "" });
    }
  }, [form, generalDetails]);

  const handleSubmit = async ({ serviceType }) => {
    const data = { serviceType: serviceType.trim() };
    try {
      if (generalDetails) {
        await dispatch(updateGeneralDetails({ matterId, data })).unwrap();
      } else {
        await dispatch(createGeneralDetails({ matterId, data })).unwrap();
      }
      message.success(
        generalDetails ? "Work type updated" : "General matter set up",
      );
      onSuccess?.();
    } catch (error) {
      message.error(error || "Unable to save the work type");
    }
  };

  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={handleSubmit}
      initialValues={{ serviceType: "" }}>
      <Alert
        type="info"
        showIcon
        message="Use General only for legal work outside the dedicated matter workflows."
        description="Matter description, parties, status, deadlines, tasks, documents and invoicing remain on the shared matter record."
        className="mb-5"
      />
      <Card bordered={false} className="bg-slate-50">
        <Form.Item
          name="serviceType"
          label="Work type"
          extra={
            <Text type="secondary">
              Choose a suggestion or enter a specific description.
            </Text>
          }
          rules={[
            { required: true, whitespace: true, message: "Enter the work type" },
            { min: 2, message: "Use at least 2 characters" },
            { max: 120, message: "Use no more than 120 characters" },
          ]}>
          <AutoComplete
            options={GENERAL_WORK_TYPE_SUGGESTIONS.map((value) => ({
              value,
            }))}
            placeholder="e.g. Demand letter or document drafting"
            maxLength={120}
            size="large"
            allowClear
            filterOption={(input, option) =>
              option.value.toLowerCase().includes(input.toLowerCase())
            }
          />
        </Form.Item>
        <Space>
          {onCancel && <Button onClick={onCancel}>Cancel</Button>}
          <Button type="primary" htmlType="submit" loading={actionLoading}>
            {generalDetails ? "Save changes" : "Set up matter"}
          </Button>
        </Space>
      </Card>
    </Form>
  );
};

export default GeneralForm;

/* eslint-disable react/prop-types */
import { memo } from "react";
import { Alert } from "antd";
import { FileTextOutlined, BankOutlined, HomeOutlined, BulbOutlined, FileProtectOutlined, FolderOutlined } from "@ant-design/icons";

const getAlertConfig = (matterType) => {
  const configs = {
    litigation: {
      icon: <FileTextOutlined />,
      message: "Litigation Details",
      description: "All litigation information (court, parties, processes, judges, hearings, etc.) will be captured in the Litigation Details form after creating this matter.",
    },
    corporate: {
      icon: <BankOutlined />,
      message: "Corporate Details",
      description: "All corporate information (transaction details, company info, financials, parties, milestones, etc.) will be captured in the Corporate Details form after creating this matter.",
    },
    property: {
      icon: <HomeOutlined />,
      message: "Property Details",
      description: "The matter nature records the legal work (such as acquisition, sale, lease or development). The Property Details form uses it to suggest a transaction workflow, then records the property's use, location, tenure and title evidence separately.",
    },
    advisory: {
      icon: <BulbOutlined />,
      message: "Advisory Details",
      description: "All advisory information (advisory type, client details, legal issues, opinions, etc.) will be captured in the Advisory Details form after creating this matter.",
    },
    retainer: {
      icon: <FileProtectOutlined />,
      message: "Retainer Details",
      description: "All retainer information (retainer type, scope of work, billing, schedule, etc.) will be captured in the Retainer Details form after creating this matter.",
    },
    general: {
      icon: <FolderOutlined />,
      message: "Other Legal Work",
      description: "Use this for legal work outside the litigation, corporate, property, retainer and advisory workflows. The shared matter record holds the instruction, parties, status, deadlines, tasks, documents and billing; the follow-up step only classifies the work type.",
    },
  };
  return configs[matterType] || null;
};

const MatterTypeSpecificForm = memo(({ matterType }) => {
  const config = getAlertConfig(matterType);

  if (!config) {
    return (
      <div className="text-center py-6">
        <span className="text-gray-500">Select a matter type to see specific fields</span>
      </div>
    );
  }

  return (
    <Alert
      type="info"
      icon={config.icon}
      message={config.message}
      description={config.description}
    />
  );
});

MatterTypeSpecificForm.displayName = "MatterTypeSpecificForm";

export default MatterTypeSpecificForm;

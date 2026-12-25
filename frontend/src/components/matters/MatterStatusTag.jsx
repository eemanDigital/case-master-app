import React from "react";
import PropTypes from "prop-types";
import { Tag } from "antd";

const MatterStatusTag = ({
  status,
  outcome,
  showLabel = true,
  size = "default",
}) => {
  const getStatusConfig = () => {
    const statusMap = {
      active: { color: "success", text: "Active" },
      pending: { color: "warning", text: "Pending" },
      "on-hold": { color: "default", text: "On Hold" },
      completed: { color: "processing", text: "Completed" },
      closed: { color: "default", text: "Closed" },
      archived: { color: "purple", text: "Archived" },
    };

    return statusMap[status] || { color: "default", text: status || "Unknown" };
  };

  const config = getStatusConfig();
  const outcomeConfig = {
    won: { color: "success", text: "Won" },
    lost: { color: "error", text: "Lost" },
    "partially-won": { color: "processing", text: "Partially Won" },
    settled: { color: "cyan", text: "Settled" },
    dismissed: { color: "error", text: "Dismissed" },
    "struck-out": { color: "error", text: "Struck Out" },
    withdrawn: { color: "warning", text: "Withdrawn" },
    other: { color: "default", text: "Other Outcome" },
  }[outcome];

  return (
    <>
      <Tag
        color={config.color}
        className={`inline-flex items-center ${size === "small" ? "text-xs px-2 py-0.5" : ""}`}>
        {showLabel ? config.text : null}
      </Tag>
      {outcomeConfig && (
        <Tag
          color={outcomeConfig.color}
          className={`inline-flex items-center ${size === "small" ? "text-xs px-2 py-0.5" : ""}`}>
          {showLabel ? outcomeConfig.text : null}
        </Tag>
      )}
    </>
  );
};

MatterStatusTag.propTypes = {
  status: PropTypes.string,
  outcome: PropTypes.string,
  showLabel: PropTypes.bool,
  size: PropTypes.string,
};

export default MatterStatusTag;

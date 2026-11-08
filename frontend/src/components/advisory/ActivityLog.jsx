import React, { useCallback, useEffect, useState } from "react";
import { Alert, Button, Card, Empty, Spin, Timeline, Typography } from "antd";
import { ReloadOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import apiService from "../../services/api";

const { Text } = Typography;

const ActivityLog = ({ advisoryId }) => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadLogs = useCallback(async () => {
    if (!advisoryId) {
      setLogs([]);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await apiService.get(
        `/audit-logs/resource/MATTER/${advisoryId}`,
      );
      if (!response?.success || !Array.isArray(response.data)) {
        throw new Error(response?.message || "Unable to load matter activity");
      }
      setLogs(response.data.filter((log) => log.action !== "VIEW"));
    } catch (loadError) {
      setError(loadError?.message || "Unable to load matter activity");
    } finally {
      setLoading(false);
    }
  }, [advisoryId]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <Card
      title="Matter Activity"
      extra={
        <Button
          icon={<ReloadOutlined />}
          onClick={loadLogs}
          loading={loading}
          aria-label="Refresh matter activity"
        />
      }>
      {error ? (
        <Alert
          type="error"
          showIcon
          message="Activity could not be loaded"
          description={error}
          action={
            <Button size="small" onClick={loadLogs}>
              Retry
            </Button>
          }
        />
      ) : loading ? (
        <div className="flex justify-center py-8">
          <Spin />
        </div>
      ) : logs.length ? (
        <Timeline
          items={logs.map((log) => ({
            color: log.status === "FAILED" ? "red" : "blue",
            children: (
              <div key={log._id}>
                <Text strong>
                  {[log.userId?.firstName, log.userId?.lastName]
                    .filter(Boolean)
                    .join(" ") || "Staff member"}
                </Text>
                <Text className="ml-2">{log.action}</Text>
                <div>
                  <Text type="secondary">{log.description}</Text>
                </div>
                <Text type="secondary" className="text-xs">
                  {dayjs(log.createdAt).format("DD MMM YYYY HH:mm")}
                </Text>
              </div>
            ),
          }))}
        />
      ) : (
        <Empty description="No matter activity has been recorded yet" />
      )}
    </Card>
  );
};

export default ActivityLog;

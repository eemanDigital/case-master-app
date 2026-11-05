import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Input,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import {
  FileTextOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  fetchGeneralMatters,
  fetchGeneralStats,
  setFilters,
  setPagination,
} from "../../redux/features/general/generalSlice";
import {
  ClientCell,
  DateCell,
  MatterNumberTag,
  MatterPageHeader,
  MatterStatCards,
} from "../../components/matters/ui/matterListKit";

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "pending", label: "Pending" },
  { value: "on-hold", label: "On hold" },
  { value: "completed", label: "Completed" },
  { value: "closed", label: "Closed" },
];

const GeneralList = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const {
    matters,
    pagination,
    filters,
    loading,
    stats,
    statsLoading,
    error,
  } = useSelector((state) => state.general);
  const [searchText, setSearchText] = useState(filters.search);

  const loadMatters = useCallback(() => {
    dispatch(
      fetchGeneralMatters({
        page: pagination.page,
        limit: pagination.limit,
        sort: "-dateOpened",
        ...filters,
      }),
    );
  }, [dispatch, filters, pagination.limit, pagination.page]);

  useEffect(() => {
    loadMatters();
  }, [loadMatters]);

  useEffect(() => {
    dispatch(fetchGeneralStats());
  }, [dispatch]);

  const handleFilter = (key, value) => {
    dispatch(setFilters({ [key]: value || "" }));
    dispatch(setPagination({ page: 1 }));
  };

  const handleSearch = (value) => {
    const search = value.trim();
    setSearchText(value);
    handleFilter("search", search);
  };

  const handleRefresh = () => {
    loadMatters();
    dispatch(fetchGeneralStats());
  };

  const serviceOptions = useMemo(
    () =>
      (stats?.byServiceType || []).map(({ _id, count }) => ({
        value: _id,
        label: `${_id} (${count})`,
      })),
    [stats],
  );

  const columns = useMemo(
    () => [
      {
        title: "Matter",
        dataIndex: "matterNumber",
        key: "matterNumber",
        width: 170,
        render: (value, matter) => (
          <MatterNumberTag
            value={value || "—"}
            onClick={() =>
              matter.generalDetail
                ? navigate(`/dashboard/matters/general/${matter._id}/details`)
                : navigate(`/dashboard/matters/general/${matter._id}/create`)
            }
          />
        ),
      },
      {
        title: "Work type",
        dataIndex: ["generalDetail", "serviceType"],
        key: "serviceType",
        render: (value) => value || <Typography.Text type="secondary">Setup required</Typography.Text>,
      },
      {
        title: "Client",
        dataIndex: "client",
        key: "client",
        render: (client) => <ClientCell client={client} />,
      },
      {
        title: "Status",
        dataIndex: "status",
        key: "status",
        render: (status) => (
          <Tag color={status === "active" ? "green" : status === "pending" ? "orange" : "default"}>
            {status || "Unknown"}
          </Tag>
        ),
      },
      {
        title: "Opened",
        dataIndex: "dateOpened",
        key: "dateOpened",
        render: (date) => <DateCell date={date} empty="—" />,
      },
      {
        title: "Expected closure",
        dataIndex: "expectedClosureDate",
        key: "expectedClosureDate",
        render: (date) => <DateCell date={date} empty="Not set" />,
      },
      {
        title: "",
        key: "action",
        align: "right",
        render: (_, matter) => (
          <Button
            type={matter.generalDetail ? "default" : "primary"}
            onClick={() =>
              navigate(
                matter.generalDetail
                  ? `/dashboard/matters/general/${matter._id}/details`
                  : `/dashboard/matters/general/${matter._id}/create`,
              )
            }>
            {matter.generalDetail ? "Open" : "Set up"}
          </Button>
        ),
      },
    ],
    [navigate],
  );

  const overview = stats?.overview || {};
  const statCards = [
    { label: "General matters", value: overview.total || 0, icon: FileTextOutlined, color: "#4f46e5" },
    { label: "Active", value: overview.active || 0, color: "#16a34a" },
    { label: "Pending", value: overview.pending || 0, color: "#d97706" },
    { label: "Completed", value: overview.completed || 0, color: "#7c3aed" },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <MatterPageHeader
        icon={<FileTextOutlined />}
        title="General matters"
        subtitle="Other legal work outside the dedicated matter workflows"
        count={pagination.total}
        actions={
          <Space wrap>
            <Button icon={<ReloadOutlined />} onClick={handleRefresh} loading={loading || statsLoading}>
              Refresh
            </Button>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => navigate("/dashboard/matters/create?type=general")}>
              New matter
            </Button>
          </Space>
        }
      />

      <div className="mx-auto flex max-w-[1600px] flex-col gap-4 p-4 sm:p-6">
        <MatterStatCards stats={statCards} loading={statsLoading} cols={4} />
        {error && (
          <Alert
            type="error"
            showIcon
            message="Unable to load General matters"
            description={error}
          />
        )}
        <Card bordered={false} className="rounded-xl shadow-sm">
          <div className="mb-4 flex flex-wrap gap-3">
            <Input.Search
              value={searchText}
              onChange={(event) => {
                setSearchText(event.target.value);
                if (!event.target.value) handleSearch("");
              }}
              onSearch={handleSearch}
              placeholder="Search matter number, title or client"
              allowClear
              enterButton={<SearchOutlined />}
              className="max-w-md"
            />
            <Select
              value={filters.status || undefined}
              options={STATUS_OPTIONS}
              placeholder="All statuses"
              allowClear
              onChange={(value) => handleFilter("status", value)}
              className="min-w-40"
            />
            <Select
              value={filters.serviceType || undefined}
              options={serviceOptions}
              placeholder="All work types"
              allowClear
              showSearch
              optionFilterProp="label"
              onChange={(value) => handleFilter("serviceType", value)}
              className="min-w-52"
            />
          </div>
          <Table
            rowKey="_id"
            columns={columns}
            dataSource={matters}
            loading={loading}
            scroll={{ x: 900 }}
            pagination={{
              current: pagination.page,
              pageSize: pagination.limit,
              total: pagination.total,
              showSizeChanger: true,
              showTotal: (total) => `${total} matters`,
            }}
            onChange={(tablePagination) =>
              dispatch(
                setPagination({
                  page: tablePagination.current,
                  limit: tablePagination.pageSize,
                }),
              )
            }
            locale={{
              emptyText: "No general matters found. Create a matter to get started.",
            }}
          />
        </Card>
      </div>
    </div>
  );
};

export default GeneralList;

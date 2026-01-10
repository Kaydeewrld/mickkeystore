"use client";

import React, { useState } from "react";
import { Icon } from "@iconify/react";
import {
  TaskDetailsModal,
  StartTaskModal,
  UpdateTaskModal,
  AddTaskModal,
} from "./TaskModals";
import { useTasks, useTaskOperations } from "../../hooks/useTasks";
import { useAuth } from "../../../../../hooks/useAuth";
import ProtectedRoute from "../../../../../components/ProtectedRoute";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { AxiosError } from "axios";
import { useEmployees } from "../../hooks/useEmployees";

interface Task {
  id: string;
  title: string;
  description: string;
  assignedTo: string;
  department: string;
  dueDate: string;
  priority: "High" | "Medium" | "Low";
  status: "Pending" | "In Progress" | "Completed";
  tags?: string[];
  createdBy?: string;
  overdue?: boolean;
}

function TaskManagement() {
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>("");
  const [selectedStatus, setSelectedStatus] = useState("All Status");
  const [selectedRole, setSelectedRole] = useState("All Roles");
  const [selectedDate, setSelectedDate] = useState("All Dates");
  const [showOverdueOnly, setShowOverdueOnly] = useState(false);
  const [showStartModal, setShowStartModal] = useState(false);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  const { user } = useAuth();
  const { createTask, updateTask, markAsInProcess } = useTaskOperations();

  // Fetch employees for the dropdown
  const { employees, loading: employeesLoading } = useEmployees({
    limit: 1000, // Get all employees
  });

  // Single API hook with all parameters - no more dual hook usage
  const {
    tasks,
    loading,
    error,
    refetch: refetchTasks,
  } = useTasks({
    user: selectedEmployeeId === "All" ? undefined : selectedEmployeeId,
    status:
      selectedStatus !== "All Status"
        ? (selectedStatus.toLowerCase() as "in process" | "completed")
        : undefined,
    task_type: "others",
    page: 1,
    limit: 50,
  });

  // Calculate status counts from API data
  const statusCounts = {
    total: tasks.length,
    pending: tasks.filter((t) => t.status === "in process").length,
    inProgress: tasks.filter((t) => t.status === "in process").length,
    completed: tasks.filter((t) => t.status === "completed").length,
  };

  const handleStartTask = (task: Task) => {
    setSelectedTask(task);
    setShowStartModal(true);
  };

  const handleUpdateTask = (task: Task) => {
    setSelectedTask(task);
    setShowUpdateModal(true);
  };

  const handleViewDetails = (task: Task) => {
    setSelectedTask(task);
    setShowDetailsModal(true);
  };

  const confirmStartTask = async () => {
    if (selectedTask) {
      try {
        await markAsInProcess(selectedTask.id);
        toast.success("Task started successfully!");
        refetchTasks(); // Refresh the task list
      } catch (error) {
        toast.error(
          (error as AxiosError<{ error?: string }>)?.response?.data?.error ||
            "Failed to start task"
        );
        console.error("Error starting task:", error);
      }
    }
  };

  const confirmUpdateTask = async (updatedTask: Task) => {
    try {
      // Convert dueDate to YYYY-MM-DD format if it's a date string
      let finishDate: string | undefined;
      if (updatedTask.dueDate) {
        try {
          // Try to parse the date and format it
          const date = new Date(updatedTask.dueDate);
          if (!isNaN(date.getTime())) {
            finishDate = date.toISOString().split("T")[0];
          } else {
            // If it's already in YYYY-MM-DD format, use it directly
            finishDate = updatedTask.dueDate;
          }
        } catch {
          finishDate = updatedTask.dueDate;
        }
      }

      await updateTask(updatedTask.id, {
        name: updatedTask.title,
        description: updatedTask.description,
        finish_date: finishDate,
        status:
          updatedTask.status === "In Progress" ? "in process" : "completed",
        task_type: updatedTask.department === "Engineer" ? "repairs" : "others",
      });
      setShowUpdateModal(false);
      toast.success("Task updated successfully!");
      refetchTasks(); // Refresh the task list
    } catch (error) {
      toast.error(
        (error as AxiosError<{ error?: string }>)?.response?.data?.error ||
          "Failed to update task"
      );
      console.error("Error updating task:", error);
    }
  };

  const handleCreateTask = async (newTask: Omit<Task, "id">) => {
    try {
      await createTask({
        name: newTask.title,
        description: newTask.description,
        start_date: new Date().toISOString().split("T")[0],
        finish_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split("T")[0], // 7 days from now
        status: "in process",
        user: user?._id || "", // Assign to current user or get from form
        task_type: newTask.department === "Engineer" ? "repairs" : "others",
      });
      toast.success("Task created successfully!");
      refetchTasks(); // Refresh the task list
    } catch (error) {
      console.error("Error creating task:", error);
      toast.error(
        (error as AxiosError<{ error?: string }>)?.response?.data?.error ||
          "Failed to create task"
      );
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "High":
        return "text-red-400 border-red-200";
      case "Medium":
        return "text-[#FBB906] border-yellow-200";
      case "Low":
        return "text-green-400 border-green-200";
      default:
        return "text-gray-600 border-gray-200";
    }
  };

  const getStatusTextColor = (status: string) => {
    switch (status) {
      case "Pending":
        return "text-white bg-red-400 border-red-200";
      case "In Progress":
        return "text-white bg-[#FBB906] border-yellow-200";
      case "Completed":
        return "text-white bg-green-600 border-green-200";
      default:
        return "text-gray-600 bg-gray-100 border-gray-200";
    }
  };

  const overdueTasks = tasks.filter(
    (task) => new Date(task.finish_date) < new Date()
  );

  // Filter tasks based on overdue filter
  const displayedTasks = showOverdueOnly
    ? tasks.filter((task) => new Date(task.finish_date) < new Date())
    : tasks;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">
            Task Management
          </h1>
          <p className="text-muted-foreground">
            Manage and track tasks for your team
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
        >
          <Icon icon="mage:plus" className="w-5 h-5" />
          Add New Task
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => {
            setSelectedStatus("All Status");
            setShowOverdueOnly(false);
          }}
          className="bg-card cursor-pointer p-4 rounded-lg shadow-sm border border-border"
        >
          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm text-muted-foreground">Total Tasks</p>

              <p className="text-2xl text-foreground font-semibold">
                {statusCounts.total}
              </p>
            </div>
            <div className="bg-muted text-foreground px-2 py-1 rounded text-sm font-medium">
              {statusCounts.total}
            </div>
          </div>
        </div>

        <div className="bg-card p-4 rounded-lg shadow-sm border border-border">
          <div
            onClick={() => {
              setSelectedStatus("in process");
              setShowOverdueOnly(false);
            }}
            className="flex cursor-pointer justify-between items-center"
          >
            <div>
              <p className="text-sm text-muted-foreground">In Progress</p>

              <p className="text-2xl text-foreground font-semibold">
                {statusCounts.inProgress}
              </p>
            </div>
            <div className="bg-yellow-500 text-white px-2 py-1 rounded text-sm font-medium">
              {statusCounts.inProgress}
            </div>
          </div>
        </div>

        <div className="bg-card p-4 rounded-lg shadow-sm border border-border">
          <div
            onClick={() => {
              setSelectedStatus("completed");
              setShowOverdueOnly(false);
            }}
            className="flex cursor-pointer justify-between items-center"
          >
            <div>
              <p className="text-sm text-muted-foreground">Completed</p>

              <p className="text-2xl text-foreground font-semibold">
                {statusCounts.completed}
              </p>
            </div>
            <div className="bg-green-600 text-white px-2 py-1 rounded text-sm font-medium">
              {statusCounts.completed}
            </div>
          </div>
        </div>

        <div className="bg-card p-4 rounded-lg shadow-sm border border-border">
          <div
            onClick={() => {
              setShowOverdueOnly(!showOverdueOnly);
              setSelectedStatus("All Status");
            }}
            className="flex cursor-pointer justify-between items-center"
          >
            <div>
              <p className="text-sm text-muted-foreground">Overdue</p>

              <p className="text-2xl text-foreground font-semibold">
                {overdueTasks.length}
              </p>
            </div>
            <div className="bg-red-500 text-white px-2 py-1 rounded text-sm font-medium">
              {overdueTasks.length}
            </div>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-card p-4 rounded-lg shadow-sm border border-border">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex-1 min-w-[200px]">
            <Select
              value={selectedEmployeeId}
              onValueChange={(value) => setSelectedEmployeeId(value)}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select employee to filter tasks" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All Employees</SelectItem>
                {employeesLoading ? (
                  <SelectItem value="loading" disabled>
                    Loading employees...
                  </SelectItem>
                ) : (
                  employees.map((employee) => (
                    <SelectItem key={employee._id} value={employee._id}>
                      {employee.firstName} {employee.lastName}
                      {employee.staffId && ` (${employee.staffId})`}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <Icon
              icon="mage:filter"
              className="w-5 h-5 text-muted-foreground"
            />
            <span className="text-sm text-muted-foreground">Filters:</span>
          </div>

          <Select
            value={selectedStatus}
            onValueChange={(value) => {
              setSelectedStatus(value);
              setShowOverdueOnly(false);
            }}
          >
            <SelectTrigger>
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All Status">All Status</SelectItem>

              <SelectItem value="in process">In Progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>

          {/* <Select
            value={selectedRole}
            onValueChange={(value) => setSelectedRole(value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="All Roles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All Roles">All Roles</SelectItem>
              <SelectItem value="Accounting">Accounting</SelectItem>
              <SelectItem value="Engineer">Engineer</SelectItem>
              <SelectItem value="Sales">Sales</SelectItem>
            </SelectContent>
          </Select> */}

          {/* <Select
            value={selectedDate}
            onValueChange={(value) => setSelectedDate(value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="All Dates" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All Dates">All Dates</SelectItem>
              <SelectItem value="Today">Today</SelectItem>
              <SelectItem value="This Week">This Week</SelectItem>
              <SelectItem value="This Month">This Month</SelectItem>
            </SelectContent>
          </Select> */}
        </div>
      </div>

      {/* Task Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full flex items-center justify-center py-12">
            <div className="text-center">
              <Icon
                icon="mage:loader"
                className="w-8 h-8 animate-spin text-primary mx-auto mb-4"
              />
              <p className="text-muted-foreground">Loading tasks...</p>
            </div>
          </div>
        ) : error ? (
          <div className="col-span-full flex items-center justify-center py-12">
            <div className="text-center text-destructive">
              <p>Error loading tasks: {error}</p>
            </div>
          </div>
        ) : tasks.length === 0 ? (
          <div className="col-span-full flex items-center justify-center py-12">
            <div className="text-center text-muted-foreground">
              <p>No tasks found</p>
            </div>
          </div>
        ) : (
          displayedTasks.map((task) => (
            <div
              key={task._id}
              className="bg-card rounded-lg shadow-sm border border-border p-6"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs px-2 py-1 rounded-full border ${getStatusTextColor(
                      task.status === "in process" ? "In Progress" : "Completed"
                    )}`}
                  >
                    {task.status === "in process" ? "In Progress" : "Completed"}
                  </span>
                </div>
                <span
                  className={`text-xs px-2 py-1 font-medium rounded-full border ${getPriorityColor(
                    "Medium"
                  )}`}
                >
                  {task.task_type === "repairs" ? "Repair" : "Other"}
                </span>
              </div>

              <h4 className="font-semibold text-foreground mb-2">
                {task.name}
              </h4>
              <p className="text-sm text-muted-foreground mb-4">
                {task.description}
              </p>

              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center">
                    <span className="text-xs text-foreground font-medium">
                      {task.user?.firstName?.charAt(0) || "U"}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm text-foreground font-medium">
                      {task.user?.firstName} {task.user?.lastName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {task.task_type}
                    </p>
                  </div>
                </div>
              </div>

              <div className="text-xs mb-4 text-muted-foreground">
                Due {new Date(task.finish_date).toLocaleDateString()}
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() =>
                    handleViewDetails({
                      id: task._id,
                      title: task.name,
                      description: task.description,
                      assignedTo: `${task.user?.firstName} ${task.user?.lastName}`,
                      department: task.task_type,
                      dueDate: new Date(task.finish_date).toLocaleDateString(),
                      priority: "Medium",
                      status:
                        task.status === "in process"
                          ? "In Progress"
                          : "Completed",
                      overdue: new Date(task.finish_date) < new Date(),
                    })
                  }
                  className="flex-1 px-3 py-2 border text-foreground border-input rounded-lg text-sm hover:bg-muted"
                >
                  View Details
                </button>
                {task.status === "in process" && (
                  <button
                    onClick={() =>
                      handleStartTask({
                        id: task._id,
                        title: task.name,
                        description: task.description,
                        assignedTo: `${task.user?.firstName} ${task.user?.lastName}`,
                        department: task.task_type,
                        dueDate: new Date(
                          task.finish_date
                        ).toLocaleDateString(),
                        priority: "Medium",
                        status: "In Progress",
                        overdue: new Date(task.finish_date) < new Date(),
                      })
                    }
                    className="flex-1 px-3 py-2 bg-primary text-primary-foreground rounded-lg text-sm hover:bg-primary/90"
                  >
                    Start
                  </button>
                )}
                {/* {task.status === "in process" && (
                  <button
                    onClick={() =>
                      handleUpdateTask({
                        id: task._id,
                        title: task.name,
                        description: task.description,
                        assignedTo: `${task.user?.firstName} ${task.user?.lastName}`,
                        department: task.task_type,
                        dueDate: new Date(
                          task.finish_date
                        ).toLocaleDateString(),
                        priority: "Medium",
                        status: "In Progress",
                        overdue: new Date(task.finish_date) < new Date(),
                      })
                    }
                    className="flex-1 px-3 py-2 bg-[#E866B7] text-white rounded-lg text-sm hover:bg-pink-600"
                  >
                    Update
                  </button>
                )} */}
              </div>
            </div>
          ))
        )}
      </div>

      {/* MODAL COMPONENTS - Using shadcn Dialog */}
      {selectedTask && (
        <StartTaskModal
          task={selectedTask}
          open={showStartModal}
          onOpenChange={(open) => {
            setShowStartModal(open);
            if (!open) setSelectedTask(null);
          }}
          onConfirm={confirmStartTask}
        />
      )}

      {selectedTask && (
        <UpdateTaskModal
          task={selectedTask}
          open={showUpdateModal}
          onOpenChange={(open) => {
            setShowUpdateModal(open);
            if (!open) setSelectedTask(null);
          }}
          onConfirm={confirmUpdateTask}
        />
      )}

      {selectedTask && (
        <TaskDetailsModal
          task={selectedTask}
          open={showDetailsModal}
          onOpenChange={(open) => {
            setShowDetailsModal(open);
            if (!open) setSelectedTask(null);
          }}
          onEdit={() => {
            setShowDetailsModal(false);
            setShowUpdateModal(true);
          }}
        />
      )}

      <AddTaskModal
        open={showAddModal}
        onOpenChange={setShowAddModal}
        onConfirm={handleCreateTask}
      />
    </div>
  );
}

const TaskManagementPage = () => {
  return <TaskManagement />;
};

export default TaskManagementPage;

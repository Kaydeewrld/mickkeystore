import React, { useState } from "react";
import { Icon } from "@iconify/react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useEmployees } from "../../hooks";

// Type definitions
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

interface TaskDetailsModalProps {
  task: Task;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: () => void;
}

interface StartTaskModalProps {
  task: Task;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (note?: string) => void;
}

interface UpdateTaskModalProps {
  task: Task;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (task: Task) => void;
}

interface AddTaskModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (task: Omit<Task, "id">) => void;
}

// Task Details Modal
export const TaskDetailsModal: React.FC<TaskDetailsModalProps> = ({
  task,
  open,
  onOpenChange,
  onEdit,
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-foreground">
            {task.title}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            View complete task details and current status
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Description */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-5 h-5 rounded-full border-2 border-border flex items-center justify-center">
                <div className="w-2 h-2 bg-muted-foreground rounded-full"></div>
              </div>
              <span className="font-medium text-foreground">Description</span>
            </div>
            <p className="text-sm text-muted-foreground ml-7">
              {task.description}
            </p>
          </div>

          {/* Assignment and Due Date */}
          <div className="flex justify-between items-start border-b border-border pb-6">
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">
                Assigned to
              </p>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center">
                  <span className="text-xs font-medium text-muted-foreground">
                    {task.assignedTo
                      .split(" ")
                      .map((n) => n[0])
                      .join("")}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {task.assignedTo}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {task.department}
                  </p>
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="flex items-center gap-1 mb-1">
                <Icon
                  icon="mage:calendar"
                  className="h-4 w-4 text-muted-foreground"
                />
                <span className="text-sm font-medium text-muted-foreground">
                  Due Date
                </span>
              </div>
              <p
                className={`text-sm font-medium ${
                  task.overdue ? "text-destructive" : "text-foreground"
                }`}
              >
                {task.dueDate}
              </p>
              {task.overdue && (
                <p className="text-xs text-destructive">Overdue</p>
              )}
            </div>
          </div>

          {/* Footer Info */}
          <div className="flex justify-between items-center text-xs text-muted-foreground">
            <span>Created by: {task.createdBy || "Alex Manager"}</span>
            <span>Task ID: #{task.id}</span>
          </div>
        </div>

        <DialogFooter className="gap-3 sm:gap-3">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="flex-1"
          >
            Close
          </Button>
          <Button
            onClick={() => {
              onEdit();
            }}
            className="flex-1 bg-primary hover:bg-primary/90"
          >
            Edit Task
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// Start Task Modal
export const StartTaskModal: React.FC<StartTaskModalProps> = ({
  task,
  open,
  onOpenChange,
  onConfirm,
}) => {
  const [note, setNote] = useState<string>("");

  const handleConfirm = (): void => {
    onConfirm(note);
    setNote("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-foreground">
            Start Task
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Confirm starting this task and move it to &quot;In Progress&quot;
            status
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Task Card */}
          <div className="bg-muted rounded-lg p-4">
            <div className="flex justify-between items-start mb-3">
              <h3 className="font-medium text-foreground">{task.title}</h3>
              <span
                className={`text-xs px-2 py-1 rounded-md font-medium border ${
                  task.priority === "High"
                    ? "border-red-500 text-red-500"
                    : task.priority === "Medium"
                    ? "border-yellow-500 text-yellow-500"
                    : "border-green-500 text-green-500"
                }`}
              >
                {task.priority}
              </span>
            </div>
            <p className="text-sm text-muted-foreground mb-3">
              {task.description}
            </p>
            <div className="flex justify-between items-center">
              <div>
                <p className="text-sm font-medium text-foreground">
                  {task.assignedTo}
                </p>
                <p className="text-xs text-muted-foreground">
                  {task.department}
                </p>
              </div>
              <p
                className={`text-sm font-medium ${
                  task.overdue ? "text-destructive" : "text-muted-foreground"
                }`}
              >
                Due {task.dueDate} {task.overdue && "(Overdue)"}
              </p>
            </div>
          </div>

          {/* Add Note */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Add a Note (Optional)
            </label>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add any Note about starting this Task"
              className="bg-muted text-foreground border-input resize-none"
              rows={3}
            />
          </div>

          {/* Warning */}
          {task.overdue && (
            <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-3 flex items-start gap-2">
              <Icon
                icon="mage:alert-triangle"
                className="h-4 w-4 text-destructive mt-0.5 flex-shrink-0"
              />
              <p className="text-sm text-destructive">
                This task is overdue. Consider updating the due date after
                starting.
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="gap-3 sm:gap-3">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            className="flex-1 bg-primary hover:bg-primary/90 gap-2"
          >
            <Icon icon="mage:check-circle" className="h-4 w-4" />
            Start Task
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// Update Task Modal
export const UpdateTaskModal: React.FC<UpdateTaskModalProps> = ({
  task,
  open,
  onOpenChange,
  onConfirm,
}) => {
  const [formData, setFormData] = useState({
    title: task.title,
    description: task.description,
    assignedTo: task.assignedTo,
    department: task.department,
    priority: task.priority,
    status: task.status,
    dueDate: task.dueDate,
    tags: task.tags?.join(", ") || "",
  });

  const handleSubmit = (): void => {
    const updatedTask: Task = {
      ...task,
      ...formData,
      tags: formData.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    };
    onConfirm(updatedTask);
  };
  const { employees } = useEmployees();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-foreground">
            Update Task
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Make changes to the task details and assignment information.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Task Title */}
          <div>
            <label className="block text-sm font-medium text-destructive mb-2">
              Task Title*
            </label>
            <Input
              type="text"
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              className="bg-muted text-foreground border-input"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-destructive mb-2">
              Description*
            </label>
            <Textarea
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              className="bg-muted text-foreground border-input resize-none"
              rows={3}
            />
          </div>

          {/* Assign to and Status */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-destructive mb-2">
                Assign to*
              </label>
              <Select
                value={formData.assignedTo}
                onValueChange={(value) =>
                  setFormData({ ...formData, assignedTo: value })
                }
              >
                <SelectTrigger className="bg-muted text-foreground border-input">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((employee) => (
                    <SelectItem key={employee._id} value={employee.name}>
                      {employee.name} ({employee.department})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Status
              </label>
              <Select
                value={formData.status}
                onValueChange={(value) =>
                  setFormData({ ...formData, status: value as Task["status"] })
                }
              >
                <SelectTrigger className="bg-muted text-foreground border-input">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="In Progress">In Progress</SelectItem>
                  <SelectItem value="Pending">Pending</SelectItem>
                  <SelectItem value="Completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Due Date and Priority */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-destructive mb-2">
                Due Date*
              </label>
              <div className="relative">
                <Input
                  type="text"
                  placeholder="Pick a date"
                  value={formData.dueDate}
                  onChange={(e) =>
                    setFormData({ ...formData, dueDate: e.target.value })
                  }
                  className="text-foreground border-input"
                />
                <Icon
                  icon="mage:calendar"
                  className="absolute right-3 top-3 h-4 w-4 text-muted-foreground pointer-events-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-destructive mb-2">
                Priority*
              </label>
              <Select
                value={formData.priority}
                onValueChange={(value) =>
                  setFormData({
                    ...formData,
                    priority: value as Task["priority"],
                  })
                }
              >
                <SelectTrigger className="bg-muted text-foreground border-input">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="High">High</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="Low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Tags (Comma separated)
            </label>
            <Input
              type="text"
              placeholder="e.g. Urgent, inventory, customer issue"
              value={formData.tags}
              onChange={(e) =>
                setFormData({ ...formData, tags: e.target.value })
              }
              className="bg-muted text-foreground border-input"
            />
          </div>
        </div>

        <DialogFooter className="gap-3 sm:gap-3 mt-6">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            className="flex-1 bg-primary hover:bg-primary/90 gap-2"
          >
            <Icon icon="mage:check-circle" className="h-4 w-4" />
            Update Task
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// Add Task Modal
export const AddTaskModal: React.FC<AddTaskModalProps> = ({
  open,
  onOpenChange,
  onConfirm,
}) => {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    assignedTo: "",
    department: "",
    priority: "Medium" as Task["priority"],
    dueDate: "",
    tags: "",
  });

  const handleSubmit = (): void => {
    const newTask: Omit<Task, "id"> = {
      ...formData,
      status: "Pending" as const,
      tags: formData.tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
    };
    onConfirm(newTask);
    onOpenChange(false);
    // Reset form
    setFormData({
      title: "",
      description: "",
      assignedTo: "",
      department: "",
      priority: "Medium",
      dueDate: "",
      tags: "",
    });
  };

  const getDepartmentForAssignee = (assignee: string): string => {
    const mapping: Record<string, string> = {
      "Margaret A": "Accounting",
      "Osas A": "Engineer",
      "Chineye Deomature": "Sales",
      Samuel: "UX Design",
    };
    return mapping[assignee] || "";
  };

  const handleAssigneeChange = (assignee: string): void => {
    setFormData({
      ...formData,
      assignedTo: assignee,
      department: getDepartmentForAssignee(assignee),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-foreground">
            Add New Task
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Create a new task and assign it to a team member with a due date and
            priority level.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Task Title */}
          <div>
            <label className="block text-sm font-medium text-destructive mb-2">
              Task Title*
            </label>
            <Input
              type="text"
              placeholder="Enter task title"
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              className="bg-muted text-foreground border-input"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-destructive mb-2">
              Description*
            </label>
            <Textarea
              placeholder="Enter task description"
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              className="bg-muted text-foreground border-input resize-none"
              rows={3}
            />
          </div>

          {/* Assign to and Priority */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-destructive mb-2">
                Assign to*
              </label>
              <Select
                value={formData.assignedTo}
                onValueChange={handleAssigneeChange}
              >
                <SelectTrigger className="bg-muted text-foreground border-input">
                  <SelectValue placeholder="Select Staff member" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Margaret A">
                    Margaret A (Accounting)
                  </SelectItem>
                  <SelectItem value="Osas A">Osas A (Engineer)</SelectItem>
                  <SelectItem value="Chineye Deomature">
                    Chineye Deomature (Sales)
                  </SelectItem>
                  <SelectItem value="Samuel">Samuel (UX Designer)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="block text-sm font-medium text-destructive mb-2">
                Priority*
              </label>
              <Select
                value={formData.priority}
                onValueChange={(value) =>
                  setFormData({
                    ...formData,
                    priority: value as Task["priority"],
                  })
                }
              >
                <SelectTrigger className="bg-muted text-foreground border-input">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="High">High</SelectItem>
                  <SelectItem value="Low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Due Date */}
          <div>
            <label className="block text-sm font-medium text-destructive mb-2">
              Due Date*
            </label>
            <div className="relative">
              <Input
                type="text"
                placeholder="Pick a date"
                value={formData.dueDate}
                onChange={(e) =>
                  setFormData({ ...formData, dueDate: e.target.value })
                }
                className="text-foreground border-input"
              />
              <Icon
                icon="mage:calendar"
                className="absolute right-3 top-3 h-4 w-4 text-muted-foreground pointer-events-none"
              />
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Tags (Comma separated)
            </label>
            <Input
              type="text"
              placeholder="e.g. Urgent, inventory, customer issue"
              value={formData.tags}
              onChange={(e) =>
                setFormData({ ...formData, tags: e.target.value })
              }
              className="bg-muted text-foreground border-input"
            />
          </div>
        </div>

        <DialogFooter className="gap-3 sm:gap-3 mt-6">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            className="flex-1 bg-primary hover:bg-primary/90 gap-2"
          >
            <Icon icon="mage:check-circle" className="h-4 w-4" />
            Create Task
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// Trigger Buttons Component (like in the design)
export const TaskActionButtons: React.FC<{
  onViewDetails: () => void;
  onStart: () => void;
}> = ({ onViewDetails, onStart }) => {
  return (
    <div className="flex gap-3">
      <Button
        variant="outline"
        onClick={onViewDetails}
        className="flex-1 rounded-lg border border-input hover:bg-muted"
      >
        View Details
      </Button>
      <Button
        onClick={onStart}
        className="flex-1 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground"
      >
        Start
      </Button>
    </div>
  );
};

'use client';
import React, { Suspense } from 'react';
import ProtectedRoute from '../../../../../../components/ProtectedRoute';

const projectsData = [
  {
    srNo: 1,
    jobName: "Design Website",
    startDate: "Feb 01, 2025",
    finishDate: "Apr 05, 2025",
    status: "Completed"
  },
  {
    srNo: 2,
    jobName: "New Month Flyer",
    startDate: "Feb 01, 2025",
    finishDate: "Feb 01, 2025",
    status: "Completed"
  },
  {
    srNo: 3,
    jobName: "Promotion Flyer",
    startDate: "April 05, 2025",
    finishDate: "March 05, 2025",
    status: "In Process"
  },
  {
    srNo: 4,
    jobName: "Project Launch",
    startDate: "Jan 12, 2025",
    finishDate: "Jan 12, 2025",
    status: "In Process"
  }
];

function ProjectsTableContent() {
  return (
    <div className="space-y-6">
      {/* Projects Table */}
      <div className="bg-card rounded-lg shadow-sm border border-border">
        <div className="px-6 py-4 border-b border-border">
          <h3 className="text-lg font-semibold text-foreground">Projects</h3>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            {/* Table Header */}
            <thead className="bg-muted">
              <tr>
                <th className="px-6 py-3 text-left text-xs text-muted-foreground tracking-wider">
                  Sr. No.
                </th>
                <th className="px-6 py-3 text-left text-xs text-muted-foreground tracking-wider">
                  Job Name
                </th>
                <th className="px-6 py-3 text-left text-xs text-muted-foreground tracking-wider">
                  Start Date
                </th>
                <th className="px-6 py-3 text-left text-xs text-muted-foreground tracking-wider">
                  Finish Date
                </th>
                <th className="px-6 py-3 text-left text-xs text-muted-foreground tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            
            {/* Table Body */}
            <tbody className="divide-y divide-border">
              {projectsData.map((project, index) => (
                <tr key={index} className="hover:bg-muted">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                    {project.srNo}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                    {project.jobName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                    {project.startDate}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-foreground">
                    {project.finishDate}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-3 py-1 text-xs font-medium rounded-sm ${
                      project.status === 'Completed' 
                        ? 'bg-green-500 text-white' 
                        : 'bg-yellow-500 text-white'
                    }`}>
                      {project.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const ProjectsTableLoadingFallback = () => (
  <div className="flex-1 bg-background min-h-screen flex items-center justify-center">
    <div className="text-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
      <p className="text-muted-foreground">Loading projects...</p>
    </div>
  </div>
);

const ProjectsPage = () => {
  return (
    <ProtectedRoute requiredRoles={['Super Admin', 'Admin', 'Staff']}>
      <Suspense fallback={<ProjectsTableLoadingFallback />}>
        <ProjectsTableContent />
      </Suspense>
    </ProtectedRoute>
  );
};

export default ProjectsPage;
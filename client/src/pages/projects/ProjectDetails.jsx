
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getProjectById } from "../../services/projectService";

const ProjectDetails = () => {
  const { id, companyId } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProject = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getProjectById(id);
        const projectData = response?.data || response?.project || response;

        if (!projectData?._id) {
          throw new Error("Project not found");
        }

        setProject(projectData);
      } catch (err) {
        console.error("Failed to fetch project:", err);
        setError(
          err.response?.data?.message || "Unable to load project details."
        );
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchProject();
  }, [id]);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <p className="text-gray-500">Loading project details...</p>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="p-6">
        <button
          onClick={() => navigate(`/dashboard/${companyId}/projects`)}
          className="mb-5 text-blue-600 hover:underline"
        >
          ← Back to Projects
        </button>

        <p className="text-red-500">{error || "Project not found."}</p>
      </div>
    );
  }

  const screenshots = project.projectScreenshots || [];
  const outcomes = project.projectOutcomes || [];

  return (
    <div className="p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <button
          onClick={() => navigate(`/dashboard/${companyId}/projects`)}
          className="text-gray-600 hover:text-blue-600 font-medium"
        >
          ← Back to Projects
        </button>

        {project.projectUrl && (
          <a
            href={project.projectUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            View Live Project ↗
          </a>
        )}
      </div>

      {/* Project Information */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 md:p-7">
        <span className="inline-block px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-sm font-medium mb-4">
          {project.projectCategory}
        </span>

        <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
          {project.projectName}
        </h1>

        <div className="mt-5">
          <h2 className="text-lg font-semibold text-gray-800 mb-2">
            Project Description
          </h2>
          <p className="text-gray-600 leading-7 whitespace-pre-line">
            {project.projectDescription || "No description available."}
          </p>
        </div>

        {outcomes.length > 0 && (
          <div className="mt-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-3">
              Project Outcomes
            </h2>

            <ul className="space-y-2">
              {outcomes.map((outcome, index) => (
                <li key={index} className="flex gap-2 text-gray-600">
                  <span className="text-green-600">✓</span>
                  <span>{outcome}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Project Screenshots */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 md:p-7">
        <h2 className="text-xl font-semibold text-gray-900 mb-5">
          Project Screenshots
        </h2>

        {screenshots.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {screenshots.map((image, index) => (
              <a
                key={index}
                href={image}
                target="_blank"
                rel="noopener noreferrer"
                className="block overflow-hidden rounded-lg border border-gray-200"
              >
                <img
                  src={image}
                  alt={`${project.projectName} screenshot ${index + 1}`}
                  className="w-full h-56 object-cover hover:scale-105 transition duration-300"
                />
              </a>
            ))}
          </div>
        ) : (
          <p className="text-gray-500">No screenshots uploaded for this project.</p>
        )}
      </div>
    </div>
  );
};

export default ProjectDetails;

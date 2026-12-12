
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getProjectById } from "../../services/projectService";
import "./Projects.css";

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

        const projectData =
          response?.data?.data ||
          response?.data ||
          response?.project ||
          response;

        if (!projectData?._id) {
          throw new Error("Project not found");
        }

        setProject(projectData);
      } catch (err) {
        console.error("Failed to fetch project:", err);

        setError(
          err?.response?.data?.message ||
          "Unable to load project details."
        );
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchProject();
  }, [id]);

  const goBack = () =>
    navigate(`/dashboard/${companyId}/projects`);

  if (loading) {
    return (
      <div className="projects-page">
        <div className="projects-state-card">
          <span className="projects-loader" />
          <p>Loading project details...</p>
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="projects-page">
        <button className="projects-back-btn" onClick={goBack}>
          ← Back to Projects
        </button>

        <div className="projects-state-card projects-empty-state">
          <div className="projects-empty-icon">!</div>
          <h3>Unable to load project</h3>
          <p>{error || "Project not found."}</p>

          <button
            className="projects-btn projects-btn-primary"
            onClick={goBack}
          >
            Back to Projects
          </button>
        </div>
      </div>
    );
  }

  const screenshots = project.projectScreenshots || [];
  const outcomes = project.projectOutcomes || [];

  // NEW: Get project technologies
  const technologies = project.projectTechnologies || [];

  return (
    <div className="projects-page project-details-page">

      {/* TOP BAR */}
      <div className="project-details-topbar">
        <button
          className="projects-back-btn"
          onClick={goBack}
        >
          ← Back to Projects
        </button>

        {project.projectUrl && (
          <a
            href={project.projectUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="projects-btn projects-btn-primary"
          >
            View Live Project ↗
          </a>
        )}
      </div>

      {/* PROJECT HERO */}
      <section className="project-details-hero">
        <div className="project-details-hero-copy">
          <span className="project-details-category">
            {project.projectCategory || "Project"}
          </span>

          <span className="projects-eyebrow">
            PROJECT OVERVIEW
          </span>

          <h1>{project.projectName}</h1>

          <p>
            {project.projectDescription ||
              "No description available."}
          </p>
        </div>

        <div
          className="project-details-hero-art"
          aria-hidden="true"
        >
          <div className="project-art-window">
            <span />
            <span />
            <span />

            <div className="project-art-lines">
              <i />
              <i />
              <i />
              <i />
            </div>
          </div>
        </div>
      </section>

      {/* PROJECT CONTENT */}
      <div className="project-details-content-grid">

        {/* PROJECT DESCRIPTION */}
        <section className="project-details-panel">
          <div className="project-panel-heading">
            <div>
              <span className="projects-eyebrow">
                ABOUT THE WORK
              </span>

              <h2>Project Description</h2>
            </div>

            <span className="project-panel-icon">
              ▤
            </span>
          </div>

          <p className="project-description-text">
            {project.projectDescription ||
              "No description available."}
          </p>
        </section>

        {/* PROJECT OUTCOMES */}
        <section className="project-details-panel">
          <div className="project-panel-heading">
            <div>
              <span className="projects-eyebrow">
                KEY HIGHLIGHTS
              </span>

              <h2>Project Outcomes</h2>
            </div>

            <span className="project-panel-icon project-outcome-icon">
              ✓
            </span>
          </div>

          {outcomes.length ? (
            <ul className="project-outcomes-list">
              {outcomes.map((outcome, index) => (
                <li key={index}>
                  <span className="project-outcome-check">
                    ✓
                  </span>

                  <span>{outcome}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="project-muted-copy">
              No outcomes have been added yet.
            </p>
          )}
        </section>

      </div>

      {/* NEW: TOOLS & TECHNOLOGIES */}
      <section className="project-details-panel project-technologies-panel">

        <div className="project-panel-heading">
          <div>
            <span className="projects-eyebrow">
              TECHNOLOGY STACK
            </span>

            <h2>Tools & Technologies</h2>

            <p>
              Technologies and tools used to develop this project.
            </p>
          </div>

          <span className="project-panel-icon">
            ⚙
          </span>
        </div>

        {technologies.length > 0 ? (
          <div className="project-technologies-list">
            {technologies.map((technology, index) => (
              <span
                className="project-technology-badge"
                key={`${technology}-${index}`}
              >
                {technology}
              </span>
            ))}
          </div>
        ) : (
          <p className="project-muted-copy">
            No tools or technologies have been added yet.
          </p>
        )}

      </section>

      {/* PROJECT SCREENSHOTS */}
      <section className="project-details-panel project-gallery-panel">

        <div className="project-panel-heading project-gallery-heading">
          <div>
            <span className="projects-eyebrow">
              VISUAL PREVIEW
            </span>

            <h2>Project Screenshots</h2>

            <p>
              Explore the screens and interfaces from this project.
            </p>
          </div>

          <span className="project-gallery-count">
            {screenshots.length}{" "}
            {screenshots.length === 1 ? "image" : "images"}
          </span>
        </div>

        {screenshots.length ? (
          <div className="project-gallery-grid">
            {screenshots.map((image, index) => (
              <a
                key={`${image}-${index}`}
                href={image}
                target="_blank"
                rel="noopener noreferrer"
                className="project-gallery-image"
                aria-label={`Open screenshot ${index + 1}`}
              >
                <img
                  src={image}
                  alt={`${project.projectName} screenshot ${index + 1}`}
                  loading="lazy"
                />

                <span>View image ↗</span>
              </a>
            ))}
          </div>
        ) : (
          <div className="projects-gallery-empty">
            <div className="projects-empty-icon">
              ▧
            </div>

            <h3>No screenshots available</h3>

            <p>
              No screenshots have been uploaded for this project yet.
            </p>
          </div>
        )}

      </section>

    </div>
  );
};

export default ProjectDetails;

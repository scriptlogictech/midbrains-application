
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  createProject,
  getCompanyProjects,
  updateProject,
  deleteProject,
} from "../../services/projectService";
import { getCompanies } from "../../services/companyService";
import { useAuth } from "../../context/AuthContext";
import "./Projects.css";

const emptyForm = {
  projectName: "",
  projectCategory: "",
  projectDescription: "",
  projectOutcomes: "",
  projectUrl: "",
  projectTechnologies: [],
};

const getArray = (response, key) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.[key])) return response[key];
  if (Array.isArray(response?.data?.[key])) return response.data[key];
  if (Array.isArray(response?.data)) return response.data;
  return [];
};

const Projects = () => {
  const { user } = useAuth();
  const { companyId: routeCompanyId } = useParams();
  const navigate = useNavigate();

  const isSuperAdmin = user?.role === "super_admin";
  const isEmployee = user?.role === "employee";

  const userCompanyId =
    user?.company?._id || user?.company || routeCompanyId || "";

  const [companies, setCompanies] = useState([]);
  const [selectedCompany, setSelectedCompany] = useState(
    isSuperAdmin ? "" : userCompanyId
  );

  const [projects, setProjects] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingProject, setEditingProject] = useState(null);

  const [form, setForm] = useState(emptyForm);
  const [selectedFiles, setSelectedFiles] = useState([]);

  // NEW: Technology input state
  const [technologyInput, setTechnologyInput] = useState("");

  // FETCH COMPANIES
  useEffect(() => {
    if (!isSuperAdmin) return;

    const fetchCompanies = async () => {
      try {
        const response = await getCompanies();
        setCompanies(getArray(response, "companies"));
      } catch (err) {
        console.error("Failed to load companies:", err);
        setError("Unable to load companies.");
      }
    };

    fetchCompanies();
  }, [isSuperAdmin]);

  // FETCH PROJECTS
  useEffect(() => {
    const fetchProjects = async () => {
      if (!selectedCompany) {
        setProjects([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const response = await getCompanyProjects(selectedCompany);
        setProjects(getArray(response, "projects"));
      } catch (err) {
        console.error("Failed to load projects:", err);

        setError(
          err?.response?.data?.message ||
            "Unable to load projects."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, [selectedCompany]);

  // PROJECT FILTERING
  const categories = useMemo(
    () => [
      "All",
      ...new Set(
        projects
          .map((p) => p.projectCategory?.trim())
          .filter(Boolean)
      ),
    ],
    [projects]
  );

  const filteredProjects = useMemo(
    () =>
      projects.filter((project) => {
        const matchesCategory =
          selectedCategory === "All" ||
          project.projectCategory === selectedCategory;

        const q = search.toLowerCase();

        const matchesSearch =
          project.projectName?.toLowerCase().includes(q) ||
          project.projectDescription?.toLowerCase().includes(q);

        return matchesCategory && matchesSearch;
      }),
    [projects, selectedCategory, search]
  );

  const groupedProjects = useMemo(
    () =>
      filteredProjects.reduce((groups, project) => {
        const category =
          project.projectCategory || "Uncategorized";

        (groups[category] ||= []).push(project);

        return groups;
      }, {}),
    [filteredProjects]
  );

  // OPEN ADD PROJECT FORM
  const openAddForm = () => {
    setEditingProject(null);
    setForm(emptyForm);
    setSelectedFiles([]);
    setTechnologyInput("");
    setError("");
    setShowForm(true);
  };

  // OPEN EDIT PROJECT FORM
  const openEditForm = (project) => {
    setEditingProject(project);

    setForm({
      projectName: project.projectName || "",
      projectCategory: project.projectCategory || "",
      projectDescription: project.projectDescription || "",
      projectOutcomes: (project.projectOutcomes || []).join("\n"),
      projectUrl: project.projectUrl || "",
      projectTechnologies: Array.isArray(project.projectTechnologies)
        ? project.projectTechnologies
        : [],
    });

    setTechnologyInput("");
    setSelectedFiles([]);
    setError("");
    setShowForm(true);
  };

  // CLOSE FORM
  const closeForm = () => {
    selectedFiles.forEach((item) =>
      URL.revokeObjectURL(item.preview)
    );

    setSelectedFiles([]);
    setTechnologyInput("");
    setShowForm(false);
    setEditingProject(null);
    setForm(emptyForm);
  };

  // HANDLE INPUT CHANGE
  const handleChange = (e) => {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };

  // NEW: ADD TECHNOLOGY
  const addTechnology = () => {
    const technology = technologyInput.trim();

    if (!technology) return;

    const alreadyExists = form.projectTechnologies.some(
      (item) =>
        item.toLowerCase() === technology.toLowerCase()
    );

    if (alreadyExists) {
      setError("This technology has already been added.");
      return;
    }

    setError("");

    setForm((previous) => ({
      ...previous,
      projectTechnologies: [
        ...previous.projectTechnologies,
        technology,
      ],
    }));

    setTechnologyInput("");
  };

  // NEW: REMOVE TECHNOLOGY
  const removeTechnology = (index) => {
    setForm((previous) => ({
      ...previous,
      projectTechnologies: previous.projectTechnologies.filter(
        (_, i) => i !== index
      ),
    }));
  };

  // HANDLE SCREENSHOT UPLOAD
  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);

    const validFiles = files.filter((file) =>
      file.type.startsWith("image/")
    );

    if (validFiles.length !== files.length) {
      setError("Please select image files only.");
    } else {
      setError("");
    }

    const remainingSlots = Math.max(
      0,
      10 - selectedFiles.length
    );

    if (validFiles.length > remainingSlots) {
      setError(
        "You can upload a maximum of 10 screenshots per request."
      );
    }

    const newFiles = validFiles
      .slice(0, remainingSlots)
      .map((file) => ({
        file,
        preview: URL.createObjectURL(file),
      }));

    setSelectedFiles((previous) => [
      ...previous,
      ...newFiles,
    ]);

    e.target.value = "";
  };

  // REMOVE SELECTED SCREENSHOT
  const removeSelectedFile = (index) =>
    setSelectedFiles((previous) => {
      const item = previous[index];

      if (item?.preview) {
        URL.revokeObjectURL(item.preview);
      }

      return previous.filter((_, i) => i !== index);
    });

  // SUBMIT PROJECT
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedCompany) {
      return setError("Please select a company.");
    }

    if (
      !form.projectName.trim() ||
      !form.projectCategory.trim() ||
      !form.projectDescription.trim()
    ) {
      return setError("Please fill in all required fields.");
    }

    const projectData = new FormData();

    projectData.append("company", selectedCompany);

    projectData.append(
      "projectName",
      form.projectName.trim()
    );

    projectData.append(
      "projectCategory",
      form.projectCategory.trim()
    );

    projectData.append(
      "projectDescription",
      form.projectDescription.trim()
    );

    projectData.append(
      "projectOutcomes",
      JSON.stringify(
        form.projectOutcomes
          .split("\n")
          .map((item) => item.trim())
          .filter(Boolean)
      )
    );

    // NEW: SEND TECHNOLOGIES TO BACKEND
    projectData.append(
      "projectTechnologies",
      JSON.stringify(form.projectTechnologies)
    );

    projectData.append(
      "projectUrl",
      form.projectUrl.trim()
    );

    selectedFiles.forEach((item) => {
      projectData.append(
        "projectScreenshots",
        item.file
      );
    });

    try {
      setSaving(true);
      setError("");

      if (editingProject) {
        await updateProject(editingProject._id, projectData);
      } else {
        await createProject(projectData);
      }

      const response = await getCompanyProjects(selectedCompany);

      setProjects(getArray(response, "projects"));

      closeForm();
    } catch (err) {
      console.error("Failed to save project:", err);

      setError(
        err?.response?.data?.message ||
          "Unable to save project."
      );
    } finally {
      setSaving(false);
    }
  };

  // DELETE PROJECT
  const handleDelete = async (projectId) => {
    if (
      !window.confirm(
        "Are you sure you want to delete this project?"
      )
    ) {
      return;
    }

    try {
      await deleteProject(projectId);

      setProjects((previous) =>
        previous.filter(
          (project) => project._id !== projectId
        )
      );
    } catch (err) {
      console.error("Failed to delete project:", err);

      setError(
        err?.response?.data?.message ||
          "Unable to delete project."
      );
    }
  };

  // ACCESS CONTROL
  if (!isSuperAdmin && !isEmployee) {
    return (
      <div className="projects-page">
        <div className="projects-state-card">
          <h2>Access Denied</h2>
          <p>
            You do not have permission to view projects.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="projects-page">

      {/* PAGE HEADER */}
      <header className="projects-page-header">
        <div>
          <span className="projects-eyebrow">
            PORTFOLIO MANAGEMENT
          </span>

          <h1>Project Showcase</h1>

          <p>
            Explore projects and their outcomes.
          </p>
        </div>

        {isSuperAdmin && (
          <button
            className="projects-btn projects-btn-primary"
            onClick={openAddForm}
          >
            ＋ Add Project
          </button>
        )}
      </header>

      {/* ERROR MESSAGE */}
      {error && (
        <div className="projects-alert" role="alert">
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss"
          >
            ×
          </button>
        </div>
      )}

      {/* COMPANY SELECTOR */}
      {isSuperAdmin && (
        <div className="projects-toolbar projects-company-toolbar">
          <div className="projects-filter-group projects-company-filter">
            <label htmlFor="project-company">
              Select Company
            </label>

            <select
              id="project-company"
              value={selectedCompany}
              onChange={(e) => {
                setSelectedCompany(e.target.value);
                setSelectedCategory("All");
              }}
            >
              <option value="">Select a company</option>

              {companies.map((company) => (
                <option
                  key={company._id}
                  value={company._id}
                >
                  {company.companyName}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* PROJECT LIST */}
      {selectedCompany ? (
        <>
          <div className="projects-toolbar">

            <div className="projects-filter-group projects-search-group">
              <label htmlFor="project-search">
                Search projects
              </label>

              <input
                id="project-search"
                type="search"
                placeholder="Search by project name or description..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="projects-filter-group projects-category-filter">
              <label htmlFor="project-category">
                Category
              </label>

              <select
                id="project-category"
                value={selectedCategory}
                onChange={(e) =>
                  setSelectedCategory(e.target.value)
                }
              >
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <div className="projects-results-count">
              <strong>{filteredProjects.length}</strong>

              <span>
                {filteredProjects.length === 1
                  ? "project"
                  : "projects"}{" "}
                found
              </span>
            </div>
          </div>

          {loading ? (
            <div className="projects-state-card">
              <span className="projects-loader" />
              <p>Loading projects...</p>
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="projects-state-card projects-empty-state">
              <div className="projects-empty-icon">▧</div>

              <h3>No projects found</h3>

              <p>
                {projects.length === 0
                  ? "No projects have been added for this company yet."
                  : "Try changing your search or category filter."}
              </p>

              {isSuperAdmin && projects.length === 0 && (
                <button
                  className="projects-btn projects-btn-primary"
                  onClick={openAddForm}
                >
                  Add your first project
                </button>
              )}
            </div>
          ) : (
            Object.entries(groupedProjects).map(
              ([category, items]) => (
                <section
                  className="projects-category-section"
                  key={category}
                >
                  <div className="projects-section-heading">
                    <div>
                      <span className="projects-section-kicker">
                        CATEGORY
                      </span>

                      <h2>{category}</h2>
                    </div>

                    <span className="projects-category-count">
                      {items.length}{" "}
                      {items.length === 1
                        ? "Project"
                        : "Projects"}
                    </span>
                  </div>

                  <div className="projects-grid">
                    {items.map((project) => (
                      <article
                        className="project-card"
                        key={project._id}
                      >
                        <div className="project-card-image">
                          {project.projectScreenshots?.[0] ? (
                            <img
                              src={project.projectScreenshots[0]}
                              alt={project.projectName}
                              loading="lazy"
                            />
                          ) : (
                            <div className="project-image-placeholder">
                              <span>▧</span>
                              <small>No project image</small>
                            </div>
                          )}

                          <span className="project-card-category">
                            {project.projectCategory}
                          </span>
                        </div>

                        <div className="project-card-content">
                          <h3>{project.projectName}</h3>

                          <p>
                            {project.projectDescription?.length > 115
                              ? `${project.projectDescription.slice(
                                  0,
                                  115
                                )}...`
                              : project.projectDescription}
                          </p>

                          <div className="project-card-footer">
                            <button
                              className="projects-btn projects-btn-secondary"
                              onClick={() =>
                                navigate(
                                  `/dashboard/${selectedCompany}/projects/${project._id}`
                                )
                              }
                            >
                              View Details <span>→</span>
                            </button>

                            {isSuperAdmin && (
                              <div className="project-card-actions">
                                <button
                                  className="projects-icon-btn"
                                  onClick={() =>
                                    openEditForm(project)
                                  }
                                  aria-label={`Edit ${project.projectName}`}
                                  title="Edit project"
                                >
                                  ✎
                                </button>

                                <button
                                  className="projects-icon-btn projects-icon-btn-danger"
                                  onClick={() =>
                                    handleDelete(project._id)
                                  }
                                  aria-label={`Delete ${project.projectName}`}
                                  title="Delete project"
                                >
                                  ⌫
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              )
            )
          )}
        </>
      ) : (
        isSuperAdmin && (
          <div className="projects-state-card projects-empty-state">
            <div className="projects-empty-icon">⌂</div>

            <h3>Select a company</h3>

            <p>
              Choose a company above to view and manage its projects.
            </p>
          </div>
        )
      )}

      {/* ADD / EDIT PROJECT MODAL */}
      {showForm && (
        <div
          className="projects-modal-backdrop"
          onClick={closeForm}
        >
          <section
            className="projects-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-form-title"
            onClick={(e) => e.stopPropagation()}
          >
            {/* MODAL HEADER */}
            <header className="projects-modal-header">
              <div>
                <span className="projects-eyebrow">
                  PROJECT INFORMATION
                </span>

                <h2 id="project-form-title">
                  {editingProject
                    ? "Edit Project"
                    : "Add New Project"}
                </h2>

                <p>
                  Enter the project details and upload screenshots.
                </p>
              </div>

              <button
                className="projects-modal-close"
                type="button"
                onClick={closeForm}
                aria-label="Close"
              >
                ×
              </button>
            </header>

            <form onSubmit={handleSubmit}>
              <div className="projects-modal-body">
                <div className="projects-form-grid">

                  {/* PROJECT NAME */}
                  <div className="projects-form-group">
                    <label htmlFor="project-name">
                      Project Name *
                    </label>

                    <input
                      id="project-name"
                      name="projectName"
                      value={form.projectName}
                      onChange={handleChange}
                      placeholder="Enter project name"
                      required
                    />
                  </div>

                  {/* PROJECT CATEGORY */}
                  <div className="projects-form-group">
                    <label htmlFor="project-category-input">
                      Project Category *
                    </label>

                    <input
                      id="project-category-input"
                      name="projectCategory"
                      value={form.projectCategory}
                      onChange={handleChange}
                      placeholder="e.g. Web Development"
                      required
                    />
                  </div>

                  {/* PROJECT DESCRIPTION */}
                  <div className="projects-form-group projects-form-full">
                    <label htmlFor="project-description">
                      Project Description *
                    </label>

                    <textarea
                      id="project-description"
                      name="projectDescription"
                      value={form.projectDescription}
                      onChange={handleChange}
                      placeholder="Describe the project..."
                      rows="4"
                      required
                    />
                  </div>

                  {/* NEW: TOOLS & TECHNOLOGIES */}
                  <div className="projects-form-group projects-form-full">
                    <label htmlFor="project-technologies">
                      Tools & Technologies
                    </label>

                    <div className="technology-input-wrapper">
                      <input
                        id="project-technologies"
                        type="text"
                        value={technologyInput}
                        onChange={(e) =>
                          setTechnologyInput(e.target.value)
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addTechnology();
                          }
                        }}
                        placeholder="e.g. React.js, Node.js, MongoDB"
                      />

                      <button
                        type="button"
                        className="projects-btn projects-btn-primary"
                        onClick={addTechnology}
                        disabled={!technologyInput.trim()}
                      >
                        + Add
                      </button>
                    </div>

                    <small>
                      Add technologies one by one. Press Enter or click Add.
                    </small>

                    {form.projectTechnologies.length > 0 && (
                      <div className="project-technologies-list">
                        {form.projectTechnologies.map(
                          (technology, index) => (
                            <span
                              className="project-technology-badge"
                              key={`${technology}-${index}`}
                            >
                              {technology}

                              <button
                                type="button"
                                onClick={() =>
                                  removeTechnology(index)
                                }
                                aria-label={`Remove ${technology}`}
                                title={`Remove ${technology}`}
                              >
                                ×
                              </button>
                            </span>
                          )
                        )}
                      </div>
                    )}
                  </div>

                  {/* PROJECT OUTCOMES */}
                  <div className="projects-form-group projects-form-full">
                    <label htmlFor="project-outcomes">
                      Project Outcomes
                    </label>

                    <textarea
                      id="project-outcomes"
                      name="projectOutcomes"
                      value={form.projectOutcomes}
                      onChange={handleChange}
                      placeholder="Enter one outcome per line"
                      rows="3"
                    />

                    <small>
                      Enter each outcome on a separate line.
                    </small>
                  </div>

                  {/* PROJECT SCREENSHOTS */}
                  <div className="projects-form-group projects-form-full">
                    <label htmlFor="project-screenshots">
                      Project Screenshots
                    </label>

                    <input
                      id="project-screenshots"
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleFileChange}
                    />

                    <small>
                      Select up to 10 images per upload. Maximum 5 MB per image.
                    </small>

                    {editingProject?.projectScreenshots?.length > 0 && (
                      <div className="projects-upload-section">
                        <strong>
                          Previously uploaded screenshots
                        </strong>

                        <div className="projects-upload-grid">
                          {editingProject.projectScreenshots.map(
                            (image, index) => (
                              <div
                                className="projects-upload-thumb"
                                key={`${image}-${index}`}
                              >
                                <img
                                  src={image}
                                  alt={`Existing screenshot ${index + 1}`}
                                />

                                <span>Uploaded</span>
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    )}

                    {selectedFiles.length > 0 && (
                      <div className="projects-upload-section">
                        <strong>
                          Selected images ({selectedFiles.length})
                        </strong>

                        <div className="projects-upload-grid">
                          {selectedFiles.map((item, index) => (
                            <div
                              className="projects-upload-thumb projects-new-thumb"
                              key={`${item.file.name}-${index}`}
                            >
                              <img
                                src={item.preview}
                                alt={item.file.name}
                              />

                              <button
                                type="button"
                                onClick={() =>
                                  removeSelectedFile(index)
                                }
                                aria-label={`Remove ${item.file.name}`}
                              >
                                ×
                              </button>

                              <span title={item.file.name}>
                                {item.file.name}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* PROJECT URL */}
                  <div className="projects-form-group projects-form-full">
                    <label htmlFor="project-url">
                      Project URL
                    </label>

                    <input
                      id="project-url"
                      name="projectUrl"
                      type="url"
                      value={form.projectUrl}
                      onChange={handleChange}
                      placeholder="https://example.com"
                    />
                  </div>

                </div>
              </div>

              {/* MODAL FOOTER */}
              <footer className="projects-modal-footer">
                <button
                  type="button"
                  className="projects-btn projects-btn-secondary"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="projects-btn projects-btn-primary"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingProject
                    ? "Update Project"
                    : "Create Project"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </div>
  );
};

export default Projects;

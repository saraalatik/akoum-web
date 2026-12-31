import { useEffect, useState } from "react";
import { api } from "../api.js";
import "./Admin.css";

const sections = [
  { label: "Overview" },
  { label: "Users", resource: "users" },
  { label: "Bookings", resource: "bookings" },
  { label: "Subjects", resource: "subjects" },
  { label: "Grade prices", resource: "grade-prices" },
  { label: "Monthly plans", resource: "monthly-plans" },
  { label: "Payments", resource: "payments" },
  { label: "Expenses", resource: "expenses" },
  { label: "Student attendance", resource: "attendance" },
  { label: "Tutor attendance", resource: "tutor-attendance" },
  { label: "Messages", resource: "messages" },
];

const fields = {
  users: [
    { name: "full_name", label: "Full name", required: true },
    { name: "username", label: "Username", required: true },
    { name: "password", label: "Password", type: "password", requiredOnCreate: true },
    { name: "phone", label: "Phone" },
    { name: "role", label: "Role", type: "select", options: ["student", "admin"] },
    { name: "grade", label: "Grade" },
  ],
  bookings: [
    { name: "student_id", label: "Student", type: "select", choices: "students" },
    { name: "subject_id", label: "Subject", type: "select", choices: "subjects" },
    { name: "session_date", label: "Session date", type: "date" },
    { name: "session_time", label: "Session time", type: "time" },
    { name: "session_type", label: "Session type", type: "select", options: ["In person", "Online"] },
    { name: "status", label: "Status", type: "select", options: ["pending", "confirmed", "completed", "cancelled"] },
    { name: "price", label: "Individual session price (USD)", type: "number", min: 0, step: "0.01" },
  ],
  subjects: [
    { name: "name", label: "Subject name", required: true },
  ],
  "grade-prices": [
    { name: "grade_name", label: "Grade", required: true },
    { name: "monthly_price", label: "Monthly plan price (USD)", type: "number", min: 0.01, step: "0.01" },
  ],
  "monthly-plans": [
    { name: "student_id", label: "Student", type: "select", choices: "students" },
    { name: "plan_month", label: "Plan month", type: "month" },
    { name: "grade_name", label: "Grade or program", type: "select", choices: "grade-plans" },
    { name: "subject_details", label: "University subjects", onlyUniversity: true },
    { name: "monthly_price", label: "Custom monthly price (USD)", type: "number", min: 0.01, step: "0.01", onlyUniversity: true },
    { name: "payment_status", label: "Plan payment status", type: "select", options: ["unpaid", "paid"] },
  ],
  payments: [
    { name: "student_id", label: "Student (optional)", type: "select", choices: "students", optional: true },
    { name: "booking_id", label: "Booking (optional)", type: "select", choices: "bookings", optional: true },
    { name: "amount", label: "Amount (USD)", type: "number", min: 0.01, step: "0.01" },
    { name: "method", label: "Payment method", type: "select", options: ["Cash", "Card", "Transfer"] },
    { name: "paid_on", label: "Payment date", type: "date" },
    { name: "note", label: "Note" },
  ],
  expenses: [
    { name: "category", label: "Category", type: "select", options: ["Salaries", "Rent", "Electricity", "Internet", "Supplies", "Maintenance", "Other"] },
    { name: "description", label: "Description", required: true },
    { name: "amount", label: "Amount (USD)", type: "number", min: 0.01, step: "0.01" },
    { name: "spent_on", label: "Expense date", type: "date" },
  ],
  attendance: [
    { name: "booking_id", label: "Booking", type: "select", choices: "bookings" },
    { name: "status", label: "Attendance", type: "select", options: ["present", "absent"] },
  ],
  "tutor-attendance": [
    { name: "tutor_name", label: "Tutor name", required: true },
    { name: "attended_on", label: "Date", type: "date" },
    { name: "status", label: "Attendance", type: "select", options: ["present", "absent", "late", "excused"] },
    { name: "notes", label: "Notes" },
  ],
  messages: [
    { name: "is_read", label: "Message has been read", type: "checkbox" },
  ],
};

const columns = {
  users: [
    ["full_name", "Name"], ["username", "Username"], ["role", "Role"], ["phone", "Phone"], ["grade", "Grade"],
  ],
  bookings: [
    ["student_name", "Student"], ["subject", "Subject"], ["session_date", "Date"],
    ["session_time", "Time"], ["session_type", "Type"], ["status", "Status"], ["price", "Session price (USD)"],
  ],
  subjects: [["name", "Subject"]],
  "grade-prices": [["grade_name", "Grade"], ["monthly_price", "Monthly price (USD)"]],
  "monthly-plans": [
    ["student_name", "Student"], ["grade_name", "Grade or program"], ["plan_month", "Month"],
    ["monthly_price", "Monthly price (USD)"], ["payment_status", "Paid status"], ["subject_details", "University subjects"],
  ],
  payments: [
    ["student_name", "Student"], ["amount", "Amount (USD)"], ["method", "Method"], ["paid_on", "Paid on"], ["note", "Note"],
  ],
  expenses: [
    ["category", "Category"], ["description", "Description"], ["amount", "Amount (USD)"], ["spent_on", "Date"],
  ],
  attendance: [
    ["student_name", "Student"], ["subject", "Subject"], ["session_date", "Session date"], ["status", "Attendance"],
  ],
  "tutor-attendance": [
    ["tutor_name", "Tutor"], ["attended_on", "Date"], ["status", "Attendance"], ["notes", "Notes"],
  ],
  messages: [
    ["name", "From"], ["email", "Email"], ["subject", "Subject"], ["message", "Message"],
    ["created_at", "Received"], ["is_read", "Read"],
  ],
};

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

function displayValue(field, value) {
  if (value === null || value === undefined || value === "") return "—";
  if (field === "price" || field === "amount" || field === "monthly_price") return money.format(Number(value));
  if (field === "is_read") return value ? "Yes" : "No";
  return String(value);
}

function today() {
  const date = new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function initialValues(resource, record) {
  const values = {};
  for (const field of fields[resource]) {
    if (field.name === "password") {
      values[field.name] = "";
    } else if (record && record[field.name] !== undefined && record[field.name] !== null) {
      values[field.name] = field.type === "time"
        ? String(record[field.name]).slice(0, 5)
        : field.type === "month"
          ? String(record[field.name]).slice(0, 7)
        : record[field.name];
    } else if (field.name === "role") {
      values[field.name] = "student";
    } else if (field.name === "status" && resource === "bookings") {
      values[field.name] = "pending";
    } else if (field.name === "status" && resource === "attendance") {
      values[field.name] = "present";
    } else if (field.name === "status" && resource === "tutor-attendance") {
      values[field.name] = "present";
    } else if (field.name === "payment_status") {
      values[field.name] = "unpaid";
    } else if (field.name === "session_type") {
      values[field.name] = "In person";
    } else if (field.name === "method") {
      values[field.name] = "Cash";
    } else if (field.name === "plan_month") {
      values[field.name] = today().slice(0, 7);
    } else if (field.name === "paid_on" || field.name === "spent_on" || field.name === "attended_on" || field.name === "session_date") {
      values[field.name] = today();
    } else if (field.name === "is_read") {
      values[field.name] = false;
    } else {
      values[field.name] = "";
    }
  }
  return values;
}

function choiceOptions(field, choices) {
  if (field.choices === "students") {
    return choices.users
      .filter((user) => user.role === "student")
      .map((user) => [user.id, `${user.full_name} (@${user.username})`]);
  }
  if (field.choices === "subjects") {
    return choices.subjects.map((subject) => [subject.id, subject.name]);
  }
  if (field.choices === "bookings") {
    return choices.bookings.map((booking) => [
      booking.id,
      `#${booking.id} · ${booking.student_name} · ${booking.subject} · ${booking.session_date}`,
    ]);
  }
  if (field.choices === "grade-plans") {
    return [...choices.gradePrices.map((price) => [price.grade_name, price.grade_name]), ["University", "University (custom price)"]];
  }
  return (field.options || []).map((option) => [option, option]);
}

function DataTable({ resource, rows, onEdit, onDelete }) {
  return (
    <div className="admin-table-wrap">
      <table className={`admin-table ${resource === "messages" ? "admin-messages-table" : ""}`}>
        <thead>
          <tr>
            {columns[resource].map(([, label]) => <th key={label}>{label}</th>)}
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {columns[resource].map(([field]) => (
                <td key={field}>{displayValue(field, row[field])}</td>
              ))}
              <td className="admin-row-actions">
                <button className="btn btn-small btn-ghost" type="button" onClick={() => onEdit(row)}>Edit</button>
                <button className="btn btn-small btn-danger" type="button" onClick={() => onDelete(row)}>Delete</button>
              </td>
            </tr>
          ))}
          {!rows.length && (
            <tr><td className="admin-empty" colSpan={columns[resource].length + 1}>No records yet.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function RecordForm({ resource, record, values, setValues, choices, onSave, onCancel, saving, error }) {
  const visibleFields = fields[resource].filter(
    (field) => !field.onlyUniversity || values.grade_name === "University",
  );
  const submit = (event) => {
    event.preventDefault();
    const body = { ...values };
    if (resource === "users" && record && !body.password) delete body.password;
    for (const key of ["student_id", "subject_id", "booking_id"]) {
      if (body[key] === "") body[key] = null;
    }
    onSave(body);
  };

  return (
    <div className="admin-modal-backdrop" role="presentation">
      <section className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="admin-form-title">
        <h2 id="admin-form-title">{record ? "Edit" : "Add"} {resource === "tutor-attendance" ? "tutor attendance" : resource.replaceAll("-", " ").replace(/^\w/, (letter) => letter.toUpperCase())}</h2>
        <form className="admin-record-form" onSubmit={submit}>
          {error && <p className="admin-error admin-form-error" role="alert">{error}</p>}
          {visibleFields.map((field) => (
            <label className="admin-form-field" key={field.name}>
              <span>{field.label}</span>
              {field.type === "select" ? (
                <select
                  required={!field.optional}
                  value={values[field.name]}
                  onChange={(event) => setValues((current) => {
                    const updated = { ...current, [field.name]: event.target.value };
                    if (resource === "monthly-plans" && field.name === "student_id") {
                      const selectedStudent = choices.users.find((item) => String(item.id) === event.target.value);
                      const studentGrade = selectedStudent?.grade;
                      updated.grade_name = studentGrade === "University"
                        || choices.gradePrices.some((price) => price.grade_name === studentGrade)
                        ? studentGrade
                        : "";
                    }
                    return updated;
                  })}
                >
                  {field.optional && <option value="">Not linked</option>}
                  {!field.optional && field.choices && <option value="" disabled>Choose...</option>}
                  {choiceOptions(field, choices).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              ) : field.type === "checkbox" ? (
                <input
                  type="checkbox"
                  checked={Boolean(values[field.name])}
                  onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.checked }))}
                />
              ) : (
                <input
                  type={field.type || "text"}
                  required={field.required || (
                    !["phone", "grade", "note", "notes", "password"].includes(field.name)
                    && field.type !== "checkbox"
                  ) || (field.requiredOnCreate && !record)}
                  min={field.min}
                  minLength={field.type === "password" ? 8 : undefined}
                  maxLength={field.type === "password" ? 72 : undefined}
                  step={field.step}
                  value={field.type === "month" && values[field.name]
                    ? String(values[field.name]).slice(0, 7)
                    : values[field.name]}
                  onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
                />
              )}
            </label>
          ))}
          {resource === "users" && record && (
            <p className="admin-form-hint">Leave password blank to keep the current password.</p>
          )}
          {resource === "users" && !record && (
            <p className="admin-form-hint">Passwords must contain at least 8 characters.</p>
          )}
          {resource === "monthly-plans" && (
            <p className="admin-form-hint">
              School prices use the configured grade rate. University plans need a custom price and subject details.
              Plan paid status is manual; record actual income separately in Payments.
            </p>
          )}
          <div className="admin-modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <article className="admin-stat">
      <span>{label}</span>
      <strong>{money.format(Number(value || 0))}</strong>
    </article>
  );
}

export default function Admin({ user, onLogout }) {
  const [section, setSection] = useState("Overview");
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [formRecord, setFormRecord] = useState(null);
  const [formValues, setFormValues] = useState({});
  const [choices, setChoices] = useState({ users: [], subjects: [], bookings: [], gradePrices: [] });
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const currentSection = sections.find((item) => item.label === section);
  const resource = currentSection?.resource;

  useEffect(() => {
    let active = true;
    const recordsPromise = resource ? api(`/admin/${resource}`) : Promise.resolve([]);
    Promise.all([recordsPromise, api("/admin/summary")])
      .then(([records, data]) => {
        if (!active) return;
        setRows(records);
        setSummary(data);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [resource, refreshKey]);

  const openForm = async (record = null) => {
    if (!resource) return;
    setError("");
    setFormRecord(record);
    setFormValues(initialValues(resource, record));
    setFormOpen(false);
    try {
      const nextChoices = { users: [], subjects: [], bookings: [], gradePrices: [] };
      if (["bookings", "payments", "monthly-plans"].includes(resource)) {
        nextChoices.users = await api("/admin/users");
      }
      if (["bookings"].includes(resource)) {
        nextChoices.subjects = await api("/admin/subjects");
      }
      if (["payments", "attendance"].includes(resource)) {
        nextChoices.bookings = await api("/admin/bookings");
        if (resource === "payments") nextChoices.users = await api("/admin/users");
      }
      if (resource === "monthly-plans") {
        nextChoices.gradePrices = await api("/admin/grade-prices");
      }
      setChoices(nextChoices);
      setFormOpen(true);
    } catch (loadError) {
      setError(loadError.message);
      setFormOpen(false);
    }
  };

  const saveRecord = async (body) => {
    setSaving(true);
    setLoading(true);
    setError("");
    try {
      const method = formRecord ? "PUT" : "POST";
      const id = formRecord ? `/${formRecord.id}` : "";
      await api(`/admin/${resource}${id}`, { method, body: JSON.stringify(body) });
      setFormOpen(false);
      setRefreshKey((current) => current + 1);
    } catch (saveError) {
      setError(saveError.message);
      setLoading(false);
    } finally {
      setSaving(false);
    }
  };

  const deleteRecord = async (record) => {
    if (!window.confirm("Delete this record? This cannot be undone.")) return;
    setLoading(true);
    setError("");
    try {
      await api(`/admin/${resource}/${record.id}`, { method: "DELETE" });
      setRefreshKey((current) => current + 1);
    } catch (deleteError) {
      setError(deleteError.message);
      setLoading(false);
    }
  };

  const signOut = async () => {
    setError("");
    try {
      await onLogout();
    } catch (logoutError) {
      setError(logoutError.message);
    }
  };

  return (
    <section className="admin-page">
      <header className="admin-header">
        <div>
          <span className="pill">Admin workspace</span>
          <h1>Dashboard</h1>
          <p>Signed in as {user.full_name} (@{user.username}).</p>
        </div>
        <button className="btn btn-ghost admin-logout" type="button" onClick={signOut}>Sign out</button>
      </header>

      <nav className="admin-tabs" aria-label="Admin sections">
        {sections.map((item) => (
          <button
            key={item.label}
            className={`admin-tab ${section === item.label ? "active" : ""}`}
            type="button"
            aria-pressed={section === item.label}
            onClick={() => {
              if (section !== item.label) {
                setLoading(true);
                setError("");
                setSection(item.label);
              }
            }}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {error && <p className="admin-error" role="alert">{error}</p>}
      {loading ? (
        <p role="status">Loading {section.toLowerCase()}...</p>
      ) : resource ? (
        <section className="admin-section">
          <div className="admin-section-heading">
            <div>
              <h2>{section}</h2>
              <span>{rows.length} record{rows.length === 1 ? "" : "s"}</span>
            </div>
            {resource !== "messages" && (
              <button className="btn btn-primary" type="button" onClick={() => openForm()}>
                Add {resource === "tutor-attendance" ? "attendance" : resource === "users" ? "user" : resource.replaceAll("-", " ").replace(/^\w/, (letter) => letter.toUpperCase())}
              </button>
            )}
          </div>
          <DataTable resource={resource} rows={rows} onEdit={openForm} onDelete={deleteRecord} />
        </section>
      ) : summary ? (
        <section className="admin-overview">
          <div className="admin-overview-heading">
            <h2>Financial overview</h2>
            <span>Amounts in USD · updated from recorded payments and expenses</span>
          </div>
          <div className="admin-period">
            <h3>Current month</h3>
            <div className="admin-stats">
              <StatCard label="Income" value={summary.month.income} />
              <StatCard label="Expenses" value={summary.month.expenses} />
              <StatCard label="Net income" value={summary.month.net} />
            </div>
          </div>
          <div className="admin-period">
            <h3>All time</h3>
            <div className="admin-stats">
              <StatCard label="Income" value={summary.allTime.income} />
              <StatCard label="Expenses" value={summary.allTime.expenses} />
              <StatCard label="Net income" value={summary.allTime.net} />
            </div>
          </div>
          <div className="admin-counts">
            <article className="admin-stat"><span>Students</span><strong>{summary.counts.students}</strong></article>
            <article className="admin-stat"><span>Bookings</span><strong>{summary.counts.bookings}</strong></article>
            <article className="admin-stat"><span>Unread messages</span><strong>{summary.counts.unread_messages}</strong></article>
            <article className="admin-stat"><span>Tutor attendance this month</span><strong>{summary.counts.tutor_attendance_month}</strong></article>
          </div>
        </section>
      ) : null}

      {formOpen && resource && (
        <RecordForm
          resource={resource}
          record={formRecord}
          values={formValues}
          setValues={setFormValues}
          choices={choices}
          onSave={saveRecord}
          onCancel={() => setFormOpen(false)}
          saving={saving}
          error={error}
        />
      )}
    </section>
  );
}

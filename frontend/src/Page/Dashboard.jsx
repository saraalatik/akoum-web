import { useEffect, useState } from "react";
import { api } from "../api.js";
import "./Admin.css";

export default function Dashboard({ user, onLogout }) {
    const [records, setRecords] = useState({ plans: [], attendance: [] });
    const [error, setError] = useState("");

    useEffect(() => {
        api("/my/records").then(setRecords).catch((e) => setError(e.message));
    }, []);

    return (
        <section className="admin-page">
            <header className="admin-header">
                <div>
                    <span className="pill">Student dashboard</span>
                    <h1>Hello, {user.full_name}</h1>
                </div>
                <button className="btn btn-ghost" type="button" onClick={onLogout}>Sign out</button>
            </header>
            {error && <p className="admin-error" role="alert">{error}</p>}

            <h2>My monthly plans</h2>
            <div className="admin-table-wrap">
                <table className="admin-table">
                    <thead><tr><th>Month</th><th>Grade</th><th>Price (USD)</th><th>Status</th></tr></thead>
                    <tbody>
                        {records.plans.map((p) => (
                            <tr key={p.id}>
                                <td>{p.plan_month.slice(0, 7)}</td><td>{p.grade_name}</td>
                                <td>{p.monthly_price}</td><td>{p.payment_status}</td>
                            </tr>
                        ))}
                        {!records.plans.length && <tr><td colSpan={4}>No plans yet.</td></tr>}
                    </tbody>
                </table>
            </div>

            <h2>My attendance</h2>
            <div className="admin-table-wrap">
                <table className="admin-table">
                    <thead><tr><th>Date</th><th>Status</th></tr></thead>
                    <tbody>
                        {records.attendance.map((a) => (
                            <tr key={a.id}><td>{a.attended_on}</td><td>{a.status}</td></tr>
                        ))}
                        {!records.attendance.length && <tr><td colSpan={2}>No attendance yet.</td></tr>}
                    </tbody>
                </table>
            </div>
        </section>
    );
}

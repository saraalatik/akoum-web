import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import Layout from "../compents/Layout.jsx";
import { api } from "../api.js";

const css = `
.grid-2 { grid-template-columns: repeat(2, 1fr); }
.svc { align-items: flex-start; text-align: left; }
.svc ul { list-style: none; margin: 6px 0 0; padding: 0; display: grid; gap: 8px; }
.svc li { font-size: 14px; color: rgba(255,255,255,.82); }
.svc li::before { content: "✓"; color: #60d0f8; margin-right: 8px; font-weight: 700; }
.svc .best { margin-top: auto; padding-top: 12px; font-size: 13px; color: #60d0f8 !important; }

.chip-list { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }
.chip-static {
  padding: 8px 18px; border-radius: 999px; font-size: 14px; color: #60d0f8;
  background: rgba(96,208,248,.1); border: 1px solid rgba(96,208,248,.3);
}

.monthly-plan { max-width: 760px; margin: 0 auto; }
.monthly-plan p { color: rgba(255,255,255,.78); line-height: 1.65; }
.monthly-price-table { width: 100%; border-collapse: collapse; text-align: left; }
.monthly-price-table th, .monthly-price-table td { padding: 12px 16px; border-bottom: 1px solid rgba(255,255,255,.1); }
.monthly-price-table th { color: rgba(255,255,255,.65); font-size: 12px; text-transform: uppercase; letter-spacing: .05em; }
.monthly-price-table td:last-child { color: #60d0f8; font-weight: 700; }
.monthly-price-wrap { overflow-x: auto; border: 1px solid rgba(255,255,255,.12); border-radius: 14px; }

.faq-list { max-width: 800px; margin: 0 auto; display: grid; gap: 12px; text-align: left; }
.faq { border-radius: 18px; padding: 0 22px; }
.faq summary { cursor: pointer; padding: 18px 0; font-weight: 600; list-style: none; display: flex; justify-content: space-between; gap: 12px; }
.faq summary::-webkit-details-marker { display: none; }
.faq summary::after { content: "+"; color: #60d0f8; font-size: 22px; line-height: 1; transition: transform .2s; }
.faq[open] summary::after { transform: rotate(45deg); }
.faq p { padding-bottom: 18px; color: rgba(255,255,255,.75); line-height: 1.65; }

@media (max-width: 760px) { .grid-2 { grid-template-columns: 1fr; } }
`;

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

const services = [
    {
        icon: "👤",
        title: "One-on-One Tutoring",
        text: "Private sessions built around your goals, pace and learning style.",
        features: ["Personal study plan", "Flexible scheduling", "Feedback after every session"],
        best: "Best for: catching up or going deeper",
    },
    {
        icon: "👥",
        title: "Group Classes",
        text: "Small groups that learn together and motivate each other.",
        features: ["Small class sizes", "Shared practice and discussion", "Lower cost per student"],
        best: "Best for: steady weekly learning",
    },
    {
        icon: "🎯",
        title: "Exam Preparation",
        text: "Focused revision to help you walk into exams prepared and calm.",
        features: ["Past papers and mock exams", "Revision schedules", "Time management tips"],
        best: "Best for: school and university exams",
    },
];

const steps = [
    { n: 1, title: "Choose a subject", text: "Tell us which subject and topics you want help with." },
    { n: 2, title: "Plan your sessions", text: "Contact the center to find a schedule that works." },
    { n: 3, title: "Start learning", text: "Build confidence with a clear plan and steady practice." },
];

const faqs = [
    { q: "How do I arrange a session?", a: "Contact the center with the subject and schedule you need, and we will help plan your sessions." },
    { q: "Where do sessions take place?", a: "Tutoring sessions take place in person at the AKOUM center." },
    { q: "Can I change or cancel a booking?", a: "Yes. You can manage your sessions from your dashboard after logging in." },
    { q: "Which subjects do you cover?", a: "We cover sciences, languages, math and computer science, with more added as new tutors join." },
];

export default function Services() {
    const [subjects, setSubjects] = useState([]);
    const [subjectsError, setSubjectsError] = useState("");
    const [gradePrices, setGradePrices] = useState([]);
    const [pricesError, setPricesError] = useState("");

    useEffect(() => {
        api("/subjects")
            .then((items) => setSubjects(items.map((item) => item.name)))
            .catch((error) => setSubjectsError(error.message));
        api("/grade-prices")
            .then(setGradePrices)
            .catch((error) => setPricesError(error.message));
    }, []);

    return (
        <Layout>
            <style>{css}</style>

            <section className="page-head">
                <span className="pill">Our Services</span>
                <h1>Learning options <span className="accent">built around you</span></h1>
                <p>Choose the format that fits your goals, schedule and budget.</p>
            </section>

            <section className="section">
                <div className="grid grid-2">
                    {services.map((s) => (
                        <article key={s.title} className="card glass svc">
                            <div className="icon">{s.icon}</div>
                            <h3>{s.title}</h3>
                            <p>{s.text}</p>
                            <ul>
                                {s.features.map((f) => <li key={f}>{f}</li>)}
                            </ul>
                            <p className="best">{s.best}</p>
                        </article>
                    ))}
                </div>
            </section>

            <section className="section">
                <h2>Monthly all-subject plan</h2>
                <p className="sub">Unlimited sessions across all subjects for one monthly price, based on school grade.</p>
                <div className="monthly-plan">
                    <div className="monthly-price-wrap">
                        <table className="monthly-price-table">
                            <thead><tr><th>Grade</th><th>Monthly price</th></tr></thead>
                            <tbody>
                                {gradePrices.map((plan) => (
                                    <tr key={plan.grade_name}>
                                        <td>{plan.grade_name}</td>
                                        <td>{money.format(Number(plan.monthly_price))} / month</td>
                                    </tr>
                                ))}
                                {!gradePrices.length && !pricesError && (
                                    <tr><td colSpan="2">Loading monthly prices...</td></tr>
                                )}
                                {pricesError && (
                                    <tr><td colSpan="2" role="alert">{pricesError}</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                    <p><strong>University students:</strong> monthly pricing is customized based on the requested subjects.</p>
                </div>
            </section>

            <section className="section">
                <h2>Subjects we teach</h2>
                <p className="sub">Subjects currently offered by the center.</p>
                <div className="chip-list">
                    {subjects.map((s) => <span key={s} className="chip-static">{s}</span>)}
                    {!subjects.length && !subjectsError && <p role="status">Loading subjects...</p>}
                    {subjectsError && <p role="alert">{subjectsError}</p>}
                </div>
            </section>

            <section className="section">
                <h2>How it works</h2>
                <p className="sub">From search to your first lesson in minutes.</p>
                <div className="grid grid-3">
                    {steps.map((s) => (
                        <article key={s.n} className="card glass">
                            <div className="num">{s.n}</div>
                            <h3>{s.title}</h3>
                            <p>{s.text}</p>
                        </article>
                    ))}
                </div>
            </section>

            <section className="section">
                <h2>Frequently asked questions</h2>
                <p className="sub">Quick answers to common questions.</p>
                <div className="faq-list">
                    {faqs.map((f) => (
                        <details key={f.q} className="faq glass">
                            <summary>{f.q}</summary>
                            <p>{f.a}</p>
                        </details>
                    ))}
                </div>
            </section>

            <section className="section">
                <div className="cta glass">
                    <h2>Ready to get started?</h2>
                    <p>Tell us what you want to learn and we will help with the next step.</p>
                    <Link to="/contact" className="btn btn-primary">Contact the Center</Link>
                </div>
            </section>
        </Layout>
    );
}
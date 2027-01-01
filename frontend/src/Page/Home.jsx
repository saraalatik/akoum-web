import { Link } from "react-router-dom";
import Layout from "../components/Layout.jsx";
import "./Home.css";

const stats = [
    { value: "8+", label: "Subjects covered" },
    { value: "1:1", label: "Personal support" },
    { value: "3", label: "Learning formats" },
    { value: "100%", label: "Focused on progress" },
];

const services = [
    {
        icon: "👤",
        title: "One-on-One Tutoring",
        text: "Personal sessions built around your pace, learning style and goals.",
    },
    {
        icon: "🎯",
        title: "Exam Preparation",
        text: "Focused revision, past papers and proven exam strategies.",
    },
];

const steps = [
    {
        number: "01",
        title: "Choose a subject",
        text: "Tell us what you want to learn and what support you need.",
    },
    {
        number: "02",
        title: "Choose a monthly plan",
        text: "Select the plan for your grade and let us know which subjects you need.",
    },
    {
        number: "03",
        title: "Start learning",
        text: "Meet your tutor and make progress with a plan built for you.",
    },
];

const feedback = [
    {
        name: "Maya R.",
        text: "My grades went up in just two months. The tutors are patient and really know their subjects.",
        rating: 5,
    },
    {
        name: "Ahmad T.",
        text: "The monthly plan helped me get support in all the subjects I needed.",
        rating: 5,
    },
    {
        name: "Nour S.",
        text: "Friendly teachers and clear explanations. I finally enjoy math.",
        rating: 4,
    },
];

const stars = (rating) =>
    "★".repeat(Math.round(rating)) + "☆".repeat(5 - Math.round(rating));

export default function Home() {
    return (
        <Layout>
            <section className="hero">
                <span className="pill">AKOUM Tutoring Center</span>
                <h1>
                    Make progress with personalized learning <span className="accent">at AKOUM</span>
                </h1>
                <p className="lead">
                    Supportive lessons, clear goals, and learning that works for you.
                </p>
                <div className="hero-actions">
                    <Link to="/contact" className="btn btn-primary">
                        Get in Touch
                    </Link>
                    <Link to="/about" className="btn btn-ghost">
                        Learn More
                    </Link>
                </div>
                <div className="stats">
                    {stats.map((stat) => (
                        <div key={stat.label} className="stat glass">
                            <strong>{stat.value}</strong>
                            <span>{stat.label}</span>
                        </div>
                    ))}
                </div>
            </section>

            <section className="section">
                <div className="section-heading">
                    <span className="pill">What we offer</span>
                    <h2>Support for every learning goal</h2>
                    <p className="sub">
                        Choose the support that fits your needs and feel confident at every
                        step.
                    </p>
                </div>
                <div className="grid grid-2">
                    {services.map((service) => (
                        <article key={service.title} className="card glass home-service">
                            <div className="icon" aria-hidden="true">
                                {service.icon}
                            </div>
                            <h3>{service.title}</h3>
                            <p>{service.text}</p>
                        </article>
                    ))}
                </div>
            </section>

            <section className="section">
                <div className="section-heading">
                    <span className="pill">Simple to get started</span>
                    <h2>Your next step is easy</h2>
                    <p className="sub">Find support and get started in three simple steps.</p>
                </div>
                <div className="grid grid-3">
                    {steps.map((step) => (
                        <article key={step.number} className="card glass home-step">
                            <span className="step-number">{step.number}</span>
                            <h3>{step.title}</h3>
                            <p>{step.text}</p>
                        </article>
                    ))}
                </div>
            </section>

            <section className="section">
                <div className="section-heading">
                    <span className="pill">Student stories</span>
                    <h2>Real progress, real confidence</h2>
                </div>
                <div className="grid grid-3">
                    {feedback.map((review) => (
                        <article key={review.name} className="card glass home-review">
                            <p className="stars" aria-label={`${review.rating} out of 5 stars`}>
                                {stars(review.rating)}
                            </p>
                            <p>“{review.text}”</p>
                            <strong>{review.name}</strong>
                        </article>
                    ))}
                </div>
            </section>

            <section className="section">
                <div className="cta glass">
                    <h2>Ready to reach your goals?</h2>
                    <p>Tell us about your learning goals and we will help you plan the next step.</p>
                    <Link to="/contact" className="btn btn-primary">
                        Contact the Center
                    </Link>
                </div>
            </section>
        </Layout>
    );
}

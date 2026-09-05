import { useLoad } from './homeData';
import { publicApi } from './api/publicApi';
import './RefinedHomePage.css';
import './RefinedHomeOverrides.css';

function SectionHeading({ eyebrow, title, action, href, onNavigate }) {
  return <div className="section-heading"><div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2></div><a className="text-link" href={href} onClick={(e) => onNavigate(e, href)}>{action} <span>↗</span></a></div>;
}

function CategoryCard({ category, title, description, services, onNavigate, type }) {
  return <article className={`category-card ${category.toLowerCase()}`}><div className="category-top"><span className="category-number">{category === 'RESIDENTIAL' ? '01' : '02'}</span><span className="category-label">{category}</span></div><h3>{title}</h3><p>{description}</p>{services.length > 0 && <ul>{services.slice(0, 4).map((service) => <li key={service.id}>{service.name}</li>)}</ul>}<a href="/request-service" onClick={(e) => onNavigate(e, type)}>Explore {category.toLowerCase()} services <span>↗</span></a></article>;
}

function ProjectCard({ project, index }) {
  return <article className={`project-card project-${index % 3}`} style={project.imageUrl ? { backgroundImage: `linear-gradient(180deg, transparent 35%, rgba(5, 18, 32, .85)), url(${project.imageUrl})` } : {}}><div><span>{project.category || 'FIELD WORK'}</span><h3>{project.title}</h3><p>{project.location || 'OM Traders project'}</p></div></article>;
}

export default function RefinedHomePage({ onNavigate }) {
  const services = useLoad(() => publicApi.getServices(), []);
  const projects = useLoad(publicApi.getProjects, []);
  const reviews = useLoad(publicApi.getReviews, []);
  const approvedReviews = reviews.data.filter((review) => !review.status || review.status === 'APPROVED');
  const request = (event, target) => onNavigate(event, '/request-service');

  return <main>
    <section className="refined-hero"><div className="refined-hero-copy"><p className="eyebrow">Electrical services & manpower</p><h1>Electrical work.<br /><em>Done right.</em></h1><p className="hero-text">From a single fan installation at home to skilled electrical manpower for your next commercial or industrial project, OM Traders has the people to get it done.</p><div className="hero-actions"><a className="button primary" href="/request-service" onClick={(e) => request(e, 'INDIVIDUAL')}>I need an electrician <span>↗</span></a><a className="button primary" href="/request-service" onClick={(e) => request(e, 'CORPORATE')}>I need electrical manpower <span>↗</span></a></div></div><div className="refined-hero-image"><div className="image-caption"><b>Careful work. Skilled people.</b><span>Residential, commercial and industrial support.</span></div></div></section>
    <section className="choice-band"><div className="choice-heading"><p className="eyebrow">How we can help</p><h2>One team. Two ways<br />we can help.</h2></div><div className="choice-grid"><article className="choice-card residential"><span>Residential</span><h3>Electrical services for your home.</h3><p>From installations and repairs to wiring and more, get a dependable electrician for the work at hand.</p><a href="/request-service" onClick={(e) => request(e, 'INDIVIDUAL')}>Explore residential <span>↗</span></a></article><article className="choice-card commercial"><span>Commercial & industrial</span><h3>Skilled manpower for your project.</h3><p>Technicians for machine installation, cable laying, electrical work and project requirements.</p><a href="/request-service" onClick={(e) => request(e, 'CORPORATE')}>Explore commercial <span>↗</span></a></article></div></section>
    <section className="intro-band"><p className="eyebrow">What we do</p><h2>Good work starts<br />with the right people.</h2><p>From a single home installation to a complex industrial project, our technicians bring the same care, clarity and discipline to every site.</p></section>
    <section className="services-focus"><div className="services-focus-heading"><p className="eyebrow">Our services</p><h2>Electrical services<br />for every kind of work.</h2><p>OM Traders provides residential electrical services and skilled electrical manpower for commercial and industrial projects.</p><a className="text-link" href="/services" onClick={(e) => onNavigate(e, '/services')}>View all services <span>↗</span></a></div><div className="category-grid"><CategoryCard category="RESIDENTIAL" title="Residential electrical services" description="From fan installations and repairs to wiring and electrical upgrades for your home." services={services.data.filter((service) => service.category === 'RESIDENTIAL')} onNavigate={onNavigate} type="INDIVIDUAL" /><CategoryCard category="COMMERCIAL & INDUSTRIAL" title="Commercial & industrial manpower" description="Skilled electrical technicians for machine installation, cable work and demanding project requirements." services={services.data.filter((service) => service.category === 'COMMERCIAL' || service.category === 'INDUSTRIAL')} onNavigate={onNavigate} type="CORPORATE" /></div></section>
    <section className="section projects-section"><SectionHeading eyebrow="Previous projects" title="A track record you can see." action="See all projects" href="/projects" onNavigate={onNavigate} /><div className="project-grid">{projects.data.slice(0, 3).map((project, index) => <ProjectCard key={project.id || index} project={project} index={index} />)}{!projects.data.length && <div className="empty-inline">Project stories will appear here as they are published.</div>}</div></section>
    <section className="how-band"><div><p className="eyebrow">How it works</p><h2>Simple from<br />the first call.</h2></div><div className="how-steps"><div><b>01</b><h3>Tell us what you need</h3><p>Share the service, site and timing through our request form.</p></div><div><b>02</b><h3>We match the right people</h3><p>Our team reviews the requirement and follows up with the next step.</p></div><div><b>03</b><h3>Work gets underway</h3><p>Skilled support arrives ready to do the job properly.</p></div></div></section>
    <section className="review-band"><div><p className="eyebrow">Customer reviews</p><h2>Trusted on the ground.</h2><a className="text-link" href="/reviews" onClick={(e) => onNavigate(e, '/reviews')}>View reviews <span>↗</span></a></div><div className="review-quote">“{approvedReviews[0]?.review || 'Professional, responsive and careful with every detail. Exactly what you want from an electrical partner.'}”<span>— {approvedReviews[0]?.customerName || 'A recent OM Traders customer'}</span></div></section>
    <section className="cta-band"><p className="eyebrow">Ready to get started?</p><h2>Tell us what you need.</h2><a className="button dark" href="/request-service" onClick={(e) => request(e, 'INDIVIDUAL')}>Request a service <span>↗</span></a></section>
  </main>;
}

import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { HiArrowLeft, HiBeaker } from 'react-icons/hi2';
import SEOHead from '../../components/shared/SEOHead.jsx';
import ScrollReveal from '../../components/shared/ScrollReveal.jsx';
import { fetchBrandById, fetchShowcaseStories } from '../../api/services';

export default function PalmSensStories() {
  const { brandId } = useParams();

  const { data: brand } = useQuery({
    queryKey: ['brand', brandId],
    queryFn: () => fetchBrandById(brandId),
    enabled: !!brandId,
  });

  const { data: stories, isLoading } = useQuery({
    queryKey: ['showcase-stories', brandId],
    queryFn: () => fetchShowcaseStories(brandId),
    enabled: !!brandId,
  });

  return (
    <>
      <SEOHead
        title={brand?.data?.name ? `${brand.data.name} — Research & Innovations` : 'Research & Innovations'}
        description={brand?.data?.description || 'Explore the latest research and applications powered by our instruments.'}
      />

      <section className="products-page-header">
        <div className="container">
          <ScrollReveal>
            <Link to="/innovations" className="product-back-link">
              <HiArrowLeft /> All Brands
            </Link>
            <div>
              <span className="page-header-badge">Research Showcase</span>
            </div>
            {brand?.data?.logo && (
              <img src={brand.data.logo} alt={brand.data.name} style={{ height: 64, marginBottom: '1rem', objectFit: 'contain' }} />
            )}
            <h1>{brand?.data?.name ? `${brand.data.name} Research Showcase` : 'Research Showcase'}</h1>
            {brand?.data?.description && <p>{brand.data.description}</p>}
          </ScrollReveal>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {isLoading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem' }}>
              <div className="spinner spinner-lg" />
            </div>
          ) : stories?.data?.length > 0 ? (
            <div className="story-list">
              {stories.data.map((story, i) => {
                const mediaSrc = story.imageUrl || story.coverImage;
                return (
                  <ScrollReveal key={story._id} delay={i * 100}>
                    <div className={`story-section ${i % 2 !== 0 ? 'story-section--reverse' : ''}`}>
                      {/* Image Column */}
                      {mediaSrc && (
                        <div className="glass-image-frame story-media-frame">
                          <img
                            src={mediaSrc}
                            alt={story.title}
                            className="story-image"
                            loading="lazy"
                          />
                        </div>
                      )}

                      {/* Text Column */}
                      <div className="story-content" style={!mediaSrc ? { gridColumn: '1 / -1' } : undefined}>
                        <h2 className="story-title-heading">{story.title}</h2>

                        {(story.researcherName || story.institution || story.studyTitle || story.applicationField) && (
                          <div className="story-meta-card">
                            {story.researcherName && (
                              <div className="story-meta-row">
                                <span className="story-meta-label">Researcher:</span>
                                <span className="story-meta-value">{story.researcherName}</span>
                              </div>
                            )}
                            {story.institution && (
                              <div className="story-meta-row">
                                <span className="story-meta-label">Institution:</span>
                                <span className="story-meta-value">{story.institution}</span>
                              </div>
                            )}
                            {story.studyTitle && (
                              <div className="story-meta-row">
                                <span className="story-meta-label">Study:</span>
                                <span className="story-meta-value">{story.studyTitle}</span>
                              </div>
                            )}
                            {story.applicationField && (
                              <div className="story-meta-row">
                                <span className="story-meta-label">Field:</span>
                                <span className="story-meta-value">
                                  <span className="badge badge-primary">{story.applicationField}</span>
                                </span>
                              </div>
                            )}
                          </div>
                        )}

                        {story.abstract && (
                          <div>
                            <h4 className="story-abstract-heading">Abstract</h4>
                            <p className="story-abstract-text">{story.abstract}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>
          ) : (
            <div className="empty-state glass-card-light">
              <div className="empty-state-icon-wrap">
                <HiBeaker className="empty-state-icon" />
              </div>
              <p className="empty-state-title">No Research Showcases Yet</p>
              <p className="empty-state-text">
                No research showcases are currently available for this brand.
              </p>
              <Link to="/innovations" className="btn btn-outline btn-sm" style={{ marginTop: '0.5rem' }}>
                <HiArrowLeft /> Explore Other Brands
              </Link>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

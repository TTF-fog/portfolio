import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPlayToggle,
  CarouselPrevious,
  CarouselViewport,
} from '@ui-sdk/react/carousel'
import { profile, projects } from './content'
import { BoardModel } from './board-model'
import { Arrow, Layout, projectsUrl } from './layout'

const featuredProjects = projects.filter(({ category, model }) => category === 'Hardware' && model)

function PagingArrow() {
  return (
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M4 12h16m-6-6 6 6-6 6" />
    </svg>
  )
}

function FeaturedWork() {
  return (
    <Carousel
      className="selected"
      render={<section />}
      aria-labelledby="selected-work-heading"
      loop
      drag={false}
      defaultPlaying
      interval={7000}
    >
      {({ page }) => (
        <>
          <div className="section-head">
            <h2 id="selected-work-heading">Selected work</h2>
            <a className="index-link" href={projectsUrl}>All projects</a>
          </div>
          <CarouselViewport className="project-viewport">
            <CarouselContent>
              {featuredProjects.map(({ id, title, year, description, model }) => (
                <CarouselItem className="project-slide" key={id} aria-label={title}>
                  <article className="project-card">
                    <div className="card-text">
                      <div className="card-title">
                        <h3>{title}</h3>
                        <span className="project-year">{year}</span>
                      </div>
                      <p>{description}</p>
                      <a className="project-link-label" href={`${projectsUrl}#${id}`}>View {title}<Arrow /></a>
                    </div>
                    {model && <BoardModel {...model} />}
                  </article>
                </CarouselItem>
              ))}
            </CarouselContent>
          </CarouselViewport>
          <div className="carousel-controls">
            <span className="carousel-position">{page} / {featuredProjects.length}</span>
            <CarouselPlayToggle className="carousel-play">
              {({ playing }) => (
                <>
                  <span aria-hidden="true">{playing ? 'Ⅱ' : '▷'}</span>
                  {playing ? 'Pause rotation' : 'Start rotation'}
                </>
              )}
            </CarouselPlayToggle>
            <div className="carousel-paging">
              <CarouselPrevious className="carousel-step" aria-label="Previous project">
                <PagingArrow />
              </CarouselPrevious>
              <CarouselNext className="carousel-step" aria-label="Next project">
                <PagingArrow />
              </CarouselNext>
            </div>
          </div>
        </>
      )}
    </Carousel>
  )
}

export function Home() {
  return (
    <Layout page="about">
      <div className="home-columns">
        <section className="intro" aria-labelledby="about-heading">
          <h1 id="about-heading">{profile.name}</h1>
          <p className="intro-copy">{profile.bio}</p>
          <a className="about-contact" href={`mailto:${profile.email}`}>Email me <Arrow /></a>
        </section>
        <FeaturedWork />
      </div>
    </Layout>
  )
}

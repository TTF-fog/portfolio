import { useEffect, useRef } from 'react'
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from '@ui-sdk/react/accordion'
import { projectGroups, projects } from './content'
import { Arrow, Layout } from './layout'
import { BoardModel } from './board-model'

export function Archive({ initialProjectId }: { initialProjectId?: string }) {
  const initialProject = projects.find(({ id }) => id === initialProjectId)
  const initialTrigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    initialTrigger.current?.focus({ preventScroll: true })
    initialTrigger.current?.scrollIntoView({ block: 'nearest' })
  }, [])

  return (
    <Layout page="projects">
      <h1 className="archive-heading">Project archive</h1>

      {projectGroups.map(({ category, projects: items }) => {
        const groupId = `group-${category.toLowerCase()}`

        return (
          <section className="archive-group" aria-labelledby={groupId} key={category}>
            <div className="group-heading">
              <h2 id={groupId}>{category}</h2>
              <span className="group-count">{items.length} {items.length === 1 ? 'project' : 'projects'}</span>
            </div>
            <Accordion
              aria-label={`${category} projects`}
              defaultValue={initialProject?.category === category ? [initialProject.id] : []}
            >
              {items.map(({ id, title, year, summary, description, cover, model, repository }) => (
                <AccordionItem id={id} value={id} key={id}>
                  <AccordionHeader>
                    <AccordionTrigger
                      ref={id === initialProject?.id ? initialTrigger : undefined}
                      className="archive-trigger"
                      aria-label={title}
                      aria-describedby={`summary-${id} year-${id}`}
                    >
                      <span className="archive-title">{title}</span>
                      <span className="archive-summary" id={`summary-${id}`}>{summary}</span>
                      <span className="archive-year" id={`year-${id}`}>{year}</span>
                      <svg className="archive-toggle-icon" aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4">
                        <path d="M4 10h12" />
                        <path className="plus-stem" d="M10 4v12" />
                      </svg>
                    </AccordionTrigger>
                  </AccordionHeader>
                  <AccordionPanel>
                    <div className="archive-detail">
                      <p>{description}</p>
                      {repository && <a className="repository-link" href={repository}>View {title} on GitHub <Arrow /></a>}
                      {model && <BoardModel {...model} />}
                      {cover && <img {...cover} />}
                    </div>
                  </AccordionPanel>
                </AccordionItem>
              ))}
            </Accordion>
          </section>
        )
      })}
    </Layout>
  )
}

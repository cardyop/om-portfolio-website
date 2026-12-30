import { portfolio } from '../../data/portfolio'
import Glass from '../layout/Glass'
import Section, { External, Label, PANEL, PRIMARY, SECONDARY, type SectionProps } from './Section'

/** One project, one lap. The picture and the words take the screen; the car is only the lap marker below. */
export default function ProjectLap({ goTo: _, ...props }: SectionProps) {
  const p = props.story.project!, facts = [['Problem', p.problem], ['What I built', p.built], ['Result', p.result], ['My role', p.role]].filter(([, text]) => text)
  return (
    <Section {...props}>
      <article className="grid gap-x-6 gap-y-3 small:gap-y-2 md:grid-cols-12 short:grid-cols-12 short:gap-x-6">
        <Glass data-fade className="self-start p-2 tiny:hidden md:order-2 md:col-span-7 md:p-3 short:order-2 short:col-span-6">
          {p.screenshot
            ? <img src={import.meta.env.BASE_URL + p.screenshot.slice(1)} alt={`${p.name} on screen`} width={1280} height={800} loading="lazy" className="aspect-[2/1] small:aspect-[7/2] w-full rounded-xl md:rounded-lg object-cover object-top md:aspect-[16/10] md:max-h-[56vh] short:max-h-[62vh]" />
            : p.exchange && (
              <dl className="flex aspect-[2/1] small:aspect-auto small:py-2 w-full flex-col justify-center gap-2 px-4 md:aspect-[16/10] md:max-h-[56vh] md:gap-4 md:px-6 lg:gap-6 lg:px-10 short:max-h-[62vh] short:gap-2 short:px-4">
                {p.exchange.map(({ who, says }) => (
                  <div key={says} className="grid grid-cols-[3.5rem_1fr] items-baseline gap-x-2 md:grid-cols-[5rem_1fr] short:grid-cols-[3.5rem_1fr]">
                    <dt className="text-xs text-paper/70 md:text-sm short:text-xs">{who}</dt>
                    <dd className={`text-base leading-6 small:text-sm small:leading-5 md:text-lg md:leading-7 lg:text-2xl lg:leading-8 short:text-sm short:leading-5 ${who === 'You' ? 'font-medium' : 'text-paper/75'}`}>{says}</dd>
                  </div>
                ))}
              </dl>
            )}
        </Glass>
        <Glass data-fade className={`min-w-0 ${PANEL} md:p-7 low:p-6 md:order-1 md:col-span-5 short:order-1 short:col-span-6`}>
          <Label lap><span className="figures">Lap {props.story.lap} of {portfolio.projects.length}</span></Label>
          <h2 id={`${props.story.id}-title`} className="headline-project">{p.name}</h2>
          <p className="mt-1 text-base text-paper/85 md:mt-3 md:text-lg short:mt-0 short:text-sm small:text-sm">{p.summary}</p>
          <dl className="mt-3 space-y-2 small:mt-2 small:space-y-1 md:mt-6 md:space-y-3 short:mt-2 short:space-y-1">
            {facts.map(([name, text]) => (
              <div key={name}>
                <dt className="text-xs text-paper/70 md:text-sm short:text-[0.6875rem] short:leading-3">{name}</dt>
                <dd className={`text-sm leading-5 small:text-[0.8125rem] small:leading-[1.125rem] md:text-base md:leading-6 short:text-xs short:leading-4 ${name === 'Result' ? 'font-medium' : 'text-paper/85'}`}>{text}</dd>
              </div>
            ))}
          </dl>
          {p.tech.length > 0 && <p className="mt-3 text-xs text-paper/70 md:mt-5 md:text-sm short:hidden small:hidden">{p.tech.join(', ')}</p>}
          <div className="mt-4 flex flex-wrap gap-3 md:mt-6 short:mt-2 small:mt-3">
            {p.liveUrl && <External href={p.liveUrl} className={PRIMARY}>Open {p.name}</External>}
            {p.githubUrl && <External href={p.githubUrl} className={p.liveUrl ? SECONDARY : PRIMARY}>See the code</External>}
          </div>
        </Glass>
      </article>
    </Section>
  )
}

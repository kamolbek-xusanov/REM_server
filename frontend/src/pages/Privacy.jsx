import { useLang } from '../i18n'
import privacy, { CONTACT_EMAIL } from '../i18n/privacy'
import { Page } from '../components/ui'

export default function Privacy() {
  const lang = useLang((s) => s.lang)
  const text = privacy[lang]
  return (
    <Page className="container-x max-w-3xl py-12">
      <h1 className="text-4xl font-bold">{text.title}</h1>
      <p className="mt-2 text-sm text-slate2-500">{text.updated}</p>
      <div className="card mt-8 space-y-8 rounded-xl3 p-7 sm:p-9">
        {text.sections.map(([heading, lines]) => (
          <section key={heading}>
            <h2 className="text-2xl font-semibold">{heading}</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed">
              {lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ))}
        <section>
          <h2 className="text-2xl font-semibold">{text.contact}</h2>
          <a href={`mailto:${CONTACT_EMAIL}`} className="link-u mt-3 inline-block text-sm text-accent">
            {CONTACT_EMAIL}
          </a>
        </section>
      </div>
    </Page>
  )
}

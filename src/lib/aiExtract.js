import Anthropic from '@anthropic-ai/sdk'

const MODEL = 'claude-opus-5-5'

const s = { type: 'string' }
const obj = (properties) => ({
  type: 'object',
  additionalProperties: false,
  required: Object.keys(properties),
  properties,
})

const CV_SCHEMA = obj({
  name: s,
  title: s,
  contacts: { type: 'array', items: obj({ icon: s, text: s }) },
  summary: s,
  sectionTitles: obj({ summary: s, skills: s, experience: s, projects: s, education: s }),
  skillGroups: {
    type: 'array',
    items: obj({
      title: s,
      layout: { type: 'string', enum: ['grid', 'row'] },
      skills: { type: 'array', items: obj({ label: s, value: s }) },
    }),
  },
  experience: { type: 'array', items: obj({ title: s, date: s, details: s }) },
  projects: {
    type: 'array',
    items: obj({
      name: s,
      date: s,
      team: s,
      client: s,
      tools: s,
      description: s,
      respTitle: s,
      responsibilities: { type: 'array', items: s },
    }),
  },
  education: { type: 'array', items: obj({ name: s, detail: s }) },
})

const LANG_NAME = { vi: 'Vietnamese', en: 'English' }

const SYSTEM = `You convert CV/resume PDFs into JSON for a personal CV editor.

Field guide:
- name: the person's full name, as written (keep uppercase if the CV uses it). title: their headline / target role.
- contacts: one entry per email, phone, birthday, location, LinkedIn/GitHub/website. icon is a single symbol: ✉ email, ☎ phone, 🎂 birthday, 📍 location, 🔗 link.
- summary: the profile/summary paragraph. Use an empty string if there is none.
- sectionTitles: the heading the CV uses for each section, in the output language.
- skillGroups: one group per skills heading. Use layout "grid" when skills read as "Category: items", with label = category and value = items. Use "row" for plain lists, with label = "" and value = the item.
- experience: one entry per job. title is "Role — Company". date is the date range as written. details holds any bullet points for the job joined with newlines, or "" when the CV lists the job's work under projects instead.
- projects: one entry per project. team is the team size (just the number when given), client is the client or country, tools is a comma-separated list. respTitle is the heading above the bullet list (e.g. "Responsibilities"). responsibilities holds one string per bullet.
- education: degrees, certificates and language qualifications. name is the qualification and detail is the institution and/or year.

Copy content faithfully. Do not invent facts, and do not drop any. Use "" for missing fields and [] for empty lists.`

export function hasApiKey(key) {
  return typeof key === 'string' && key.trim().length > 20
}

async function fileToBase64(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer)
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  return btoa(binary)
}

/**
 * Send the PDF to Claude and get back a CV object in the editor's shape, written in `lang`.
 * The API key stays in this browser (localStorage) — this app is for personal use only.
 */
export async function extractCvWithClaude({ apiKey, arrayBuffer, lang }) {
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true })
  const data = await fileToBase64(arrayBuffer)

  const stream = client.beta.messages.stream({
    model: MODEL,
    max_tokens: 32000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'low', format: { type: 'json_schema', schema: CV_SCHEMA } },
    system: SYSTEM,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data } },
          {
            type: 'text',
            text: `Extract this CV. Write every text value in ${LANG_NAME[lang]}; translate when the CV is in another language, but keep names of people, companies, products and tools as they are.`,
          },
        ],
      },
    ],
  })
  const message = await stream.finalMessage()

  if (message.stop_reason === 'refusal') throw new Error('Claude declined to process this document.')
  if (message.stop_reason === 'max_tokens') throw new Error('The CV is too long for one extraction. Try the offline parser instead.')
  const text = message.content.filter((b) => b.type === 'text').map((b) => b.text).join('')
  return JSON.parse(text)
}

export function describeApiError(err) {
  if (err instanceof Anthropic.AuthenticationError) return 'Invalid API key. Check it in Settings.'
  if (err instanceof Anthropic.PermissionDeniedError) return 'This API key is not allowed to use the model.'
  if (err instanceof Anthropic.RateLimitError) return 'Rate limited by the API. Wait a moment and try again.'
  if (err instanceof Anthropic.APIConnectionError) return 'Could not reach the Claude API (network error).'
  if (err instanceof Anthropic.APIError) return `Claude API error ${err.status}: ${err.message}`
  return err?.message || String(err)
}

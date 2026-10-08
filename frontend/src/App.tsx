import { FormEvent, useState } from 'react'
import './App.css'

type Note = {
  id: number
  title: string
  content: string
  created_at: string
}

type ApiError = {
  detail?: string | Array<{ msg?: string }>
}

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'

async function errorMessage(response: Response): Promise<string> {
  const fallback = `Request failed with status ${response.status}.`

  try {
    const body = (await response.json()) as ApiError
    if (typeof body.detail === 'string') {
      return body.detail
    }
    if (Array.isArray(body.detail)) {
      return body.detail.map((item) => item.msg).filter(Boolean).join(' ') || fallback
    }
  } catch {
    return fallback
  }

  return fallback
}

export default function App() {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [createMessage, setCreateMessage] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [searchTitle, setSearchTitle] = useState('')
  const [foundNote, setFoundNote] = useState<Note | null>(null)
  const [searchMessage, setSearchMessage] = useState('')
  const [isSearching, setIsSearching] = useState(false)

  async function createNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setCreateMessage('')
    setIsCreating(true)

    try {
      const response = await fetch(`${API_URL}/api/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content }),
      })

      if (!response.ok) {
        throw new Error(await errorMessage(response))
      }

      const savedNote = (await response.json()) as Note
      setCreateMessage(`Saved “${savedNote.title}”.`)
      setTitle('')
      setContent('')
    } catch (error) {
      setCreateMessage(error instanceof Error ? error.message : 'Unable to save the note.')
    } finally {
      setIsCreating(false)
    }
  }

  async function findNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFoundNote(null)
    setSearchMessage('')
    setIsSearching(true)

    try {
      const params = new URLSearchParams({ title: searchTitle })
      const response = await fetch(`${API_URL}/api/notes?${params.toString()}`)

      if (!response.ok) {
        throw new Error(await errorMessage(response))
      }

      setFoundNote((await response.json()) as Note)
    } catch (error) {
      setSearchMessage(error instanceof Error ? error.message : 'Unable to find the note.')
    } finally {
      setIsSearching(false)
    }
  }

  return (
    <main className="page-shell">
      <header className="hero">
        <p className="eyebrow">Walking skeleton</p>
        <h1>Notes, minus the clutter.</h1>
        <p className="intro">
          Save a thought to PostgreSQL, then retrieve it by its title.
        </p>
      </header>

      <section className="workspace" aria-label="Notes workspace">
        <article className="panel">
          <div className="panel-heading">
            <span className="step">01</span>
            <div>
              <h2>Create a note</h2>
              <p>Give every note a unique title.</p>
            </div>
          </div>

          <form onSubmit={createNote}>
            <label htmlFor="note-title">Title</label>
            <input
              id="note-title"
              name="title"
              maxLength={200}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Sprint retro"
              required
              value={title}
            />

            <label htmlFor="note-content">Note</label>
            <textarea
              id="note-content"
              name="content"
              maxLength={10000}
              onChange={(event) => setContent(event.target.value)}
              placeholder="What should we remember?"
              required
              rows={8}
              value={content}
            />

            <button disabled={isCreating} type="submit">
              {isCreating ? 'Saving…' : 'Save note'}
            </button>
            <p className="form-message" aria-live="polite">
              {createMessage}
            </p>
          </form>
        </article>

        <article className="panel panel-search">
          <div className="panel-heading">
            <span className="step">02</span>
            <div>
              <h2>Find a note</h2>
              <p>Search by its exact title. Capitalization does not matter.</p>
            </div>
          </div>

          <form className="search-form" onSubmit={findNote}>
            <label htmlFor="search-title">Title</label>
            <div className="search-row">
              <input
                id="search-title"
                name="searchTitle"
                maxLength={200}
                onChange={(event) => setSearchTitle(event.target.value)}
                placeholder="Sprint retro"
                required
                value={searchTitle}
              />
              <button disabled={isSearching} type="submit">
                {isSearching ? 'Searching…' : 'Find note'}
              </button>
            </div>
          </form>

          <p className="form-message" aria-live="polite">
            {searchMessage}
          </p>

          {foundNote && (
            <section className="note-result" aria-live="polite">
              <div className="note-meta">
                <span>Saved note</span>
                <time dateTime={foundNote.created_at}>
                  {new Date(foundNote.created_at).toLocaleString()}
                </time>
              </div>
              <h3>{foundNote.title}</h3>
              <p>{foundNote.content}</p>
            </section>
          )}
        </article>
      </section>
    </main>
  )
}

import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'

const API_URL = 'https://jsonplaceholder.typicode.com'

type Post = {
  id: number
  userId: number
  title: string
  body: string
}

type User = {
  id: number
  name: string
  email: string
}

type PostForm = {
  title: string
  body: string
}

function App() {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [selectedPostId, setSelectedPostId] = useState<number | null>(null)
  const [selectedPost, setSelectedPost] = useState<Post | null>(null)
  const [author, setAuthor] = useState<User | null>(null)
  const [detailsLoading, setDetailsLoading] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PostForm>()

  async function loadPosts() {
    setLoading(true)
    setError('')

    try {
      const response = await fetch(`${API_URL}/posts?_limit=10`)
      if (!response.ok) {
        throw new Error(`Помилка HTTP: ${response.status}`)
      }
      const data = (await response.json()) as Post[]
      setPosts(data)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не вдалося завантажити пости')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (selectedPostId === null) return

    const controller = new AbortController()

    async function loadDetails() {
      setDetailsLoading(true)
      setError('')

      try {
        const postResponse = await fetch(`${API_URL}/posts/${selectedPostId}`, {
          signal: controller.signal,
        })
        if (!postResponse.ok) {
          throw new Error(`Помилка HTTP: ${postResponse.status}`)
        }
        const post = (await postResponse.json()) as Post

        const userResponse = await fetch(`${API_URL}/users/${post.userId}`, {
          signal: controller.signal,
        })
        if (!userResponse.ok) {
          throw new Error(`Помилка HTTP: ${userResponse.status}`)
        }
        const user = (await userResponse.json()) as User

        setSelectedPost(post)
        setAuthor(user)
      } catch (requestError) {
        if (requestError instanceof Error && requestError.name === 'AbortError') return
        console.error(requestError)
        setError(requestError instanceof Error ? requestError.message : 'Не вдалося завантажити деталі')
      } finally {
        if (!controller.signal.aborted) setDetailsLoading(false)
      }
    }

    void loadDetails()

    return () => controller.abort()
  }, [selectedPostId])

  async function createPost(formData: PostForm) {
    setError('')
    setSuccess('')

    try {
      const response = await fetch(`${API_URL}/posts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      if (!response.ok) {
        throw new Error(`Помилка HTTP: ${response.status}`)
      }
      const createdPost = (await response.json()) as Post
      setPosts((currentPosts) => [createdPost, ...currentPosts])
      reset()
      setSuccess(`Успішно створено пост з ID: ${createdPost.id}`)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не вдалося створити пост')
    }
  }

  async function deletePost(postId: number) {
    setError('')

    try {
      const response = await fetch(`${API_URL}/posts/${postId}`, { method: 'DELETE' })
      if (!response.ok) {
        throw new Error(`Помилка HTTP: ${response.status}`)
      }
      setPosts((currentPosts) => currentPosts.filter((post) => post.id !== postId))
      if (selectedPostId === postId) {
        setSelectedPostId(null)
        setSelectedPost(null)
        setAuthor(null)
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Не вдалося видалити пост')
    }
  }

  return (
    <div className="page-shell">
      <header className="card page-header">
        <div className="header-badges">
          <span className="badge badge--primary">Домашнє завдання №9</span>
          <span className="badge">Fetch API · React Hook Form · AbortController</span>
        </div>
        <h1 className="page-title">Панель керування блогом</h1>
        <p className="page-subtitle">
          Завантаження постів, створення нового поста, видалення та перегляд деталей автора.
        </p>
      </header>

      <main className="dashboard-grid">
        <div className="stack">
          <section className="card stack" aria-labelledby="create-post-heading">
            <h2 id="create-post-heading" className="section-title">Створити новий пост (POST)</h2>

            <form className="post-form" onSubmit={handleSubmit(createPost)} noValidate>
              <div className="form-field">
                <label htmlFor="post-title">Назва поста (Title) <span aria-hidden="true">*</span></label>
                <input
                  id="post-title"
                  type="text"
                  placeholder="Наприклад: Як працює AbortController у Fetch API"
                  aria-invalid={Boolean(errors.title)}
                  {...register('title', {
                    required: "Назва поста обов'язкова",
                    minLength: { value: 3, message: 'Мінімум 3 символи' },
                  })}
                />
                <p className="field-hint">Обов'язкове поле.</p>
                <p className="field-error">{errors.title?.message}</p>
              </div>

              <div className="form-field">
                <label htmlFor="post-body">Текст поста (Body) <span aria-hidden="true">*</span></label>
                <textarea
                  id="post-body"
                  rows={4}
                  placeholder="Введіть основний текст публікації..."
                  aria-invalid={Boolean(errors.body)}
                  {...register('body', {
                    required: "Текст поста обов'язковий",
                    minLength: { value: 10, message: 'Мінімум 10 символів' },
                  })}
                />
                <p className="field-hint">Обов'язкове поле.</p>
                <p className="field-error">{errors.body?.message}</p>
              </div>

              <button type="submit" className="btn-primary btn-full">Опублікувати пост</button>
            </form>

            {success && <div className="alert alert--success" role="status">{success}</div>}
          </section>

          <section className="card stack" aria-labelledby="posts-list-heading">
            <div className="section-header">
              <h2 id="posts-list-heading" className="section-title">Список постів ({posts.length})</h2>
              <button type="button" className="btn-primary" onClick={loadPosts} disabled={loading}>
                Завантажити пости
              </button>
            </div>

            {loading && (
              <div className="loading-box">
                <span>Завантаження постів...</span>
                <progress className="loading-bar" aria-label="Завантаження списку постів" />
              </div>
            )}

            {error && <div className="alert alert--error" role="alert">{error}</div>}

            <ul className="posts-list">
              {posts.map((post) => (
                <li key={post.id} className={`post-item ${selectedPostId === post.id ? 'post-item--selected' : ''}`}>
                  <div className="post-item__content">
                    <span className="post-item__meta">Пост #{post.id} · Автор #{post.userId}</span>
                    <h3 className="post-item__title">{post.title}</h3>
                    <p className="post-item__excerpt">
                      {post.body.length > 110 ? `${post.body.slice(0, 110)}...` : post.body}
                    </p>
                  </div>
                  <div className="post-item__actions">
                    <button type="button" className="btn-secondary" onClick={() => setSelectedPostId(post.id)}>Деталі</button>
                    <button type="button" className="btn-danger" onClick={() => void deletePost(post.id)}>Видалити</button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="stack" aria-labelledby="post-details-heading">
          <section className="card stack">
            <h2 id="post-details-heading" className="section-title">Деталі поста та автор</h2>

            {detailsLoading && (
              <div className="loading-box"><span>Завантаження деталей...</span></div>
            )}

            {selectedPost && author && !detailsLoading && (
              <article className="details-card">
                <div className="details-card__header">
                  <span className="badge badge--primary">Пост #{selectedPost.id}</span>
                  <span className="badge">GET /posts/{selectedPost.id} + /users/{selectedPost.userId}</span>
                </div>
                <h3 className="details-card__title">{selectedPost.title}</h3>
                <p className="details-card__body">{selectedPost.body}</p>
                <div className="author-box">
                  <p className="author-box__label">Інформація про автора</p>
                  <p className="author-box__info">
                    Автор: <strong>{author.name}</strong> (Email:{' '}
                    <a href={`mailto:${author.email}`}>{author.email}</a>)
                  </p>
                </div>
              </article>
            )}

            {selectedPostId === null && (
              <div className="empty-state">
                <p className="empty-state__title">Пост ще не обрано</p>
                <p>Оберіть будь-який пост у списку ліворуч.</p>
              </div>
            )}
          </section>
        </aside>
      </main>
    </div>
  )
}

export default App

import { profileSource } from '../profiles.js'
import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { d1, d1One } from '../d1.js'
import { authenticate, requireRole } from '../auth.js'
import { validateField } from '../logic.js'

export const postsRouter = Router()

// Bentuk respons harus cocok dengan yang dibaca src/PostCard.jsx:
// {id, author, tag, title, body, count, liked, comments:[{name,text}]}.
postsRouter.get('/posts', authenticate(false), async (req, res, next) => {
  try {
    const posts = await d1(
      'SELECT id, author_label as author, tag, title, body FROM posts ORDER BY created_at DESC',
    )
    const counts = await d1('SELECT post_id, COUNT(*) as count FROM likes GROUP BY post_id')
    const countByPost = new Map(counts.map((c) => [c.post_id, c.count]))

    const comments = await d1(
      `SELECT c.post_id, CASE WHEN m.kind='staff' THEN 'Pengelola web' ELSE m.name END AS name, c.text FROM comments c
       JOIN accounts a ON a.id = c.account_id
       JOIN ${profileSource()} m ON m.id = a.member_id
       ORDER BY c.created_at`,
    )
    const commentsByPost = new Map()
    for (const c of comments) {
      if (!commentsByPost.has(c.post_id)) commentsByPost.set(c.post_id, [])
      commentsByPost.get(c.post_id).push({ name: c.name, text: c.text })
    }

    let likedPosts = new Set()
    if (req.account) {
      const liked = await d1('SELECT post_id FROM likes WHERE account_id = ?', [req.account.accountId])
      likedPosts = new Set(liked.map((l) => l.post_id))
    }

    res.json(
      posts.map((p) => ({
        ...p,
        count: countByPost.get(p.id) ?? 0,
        liked: likedPosts.has(p.id),
        comments: commentsByPost.get(p.id) ?? [],
      })),
    )
  } catch (error) {
    next(error)
  }
})

postsRouter.post('/posts', authenticate(true), requireRole('admin', 'korwil'), async (req, res, next) => {
  try {
    const title = validateField(req.body?.title, 120)
    const body = validateField(req.body?.body, 800)
    if (!title || !body) return res.status(400).json({ error: 'Periksa isian judul dan isi.' })

    const id = 'post-' + randomUUID()
    const authorLabel = req.account.role === 'admin' ? 'Pengurus Regional' : 'Korwil ' + req.account.area
    await d1(
      'INSERT INTO posts (id, author_account_id, author_label, tag, title, body) VALUES (?, ?, ?, ?, ?, ?)',
      [id, req.account.accountId, authorLabel, 'Pengumuman', title, body],
    )
    res.status(201).json({ ok: true })
  } catch (error) {
    next(error)
  }
})

postsRouter.post('/likes', authenticate(true), async (req, res, next) => {
  try {
    const { id, like } = req.body ?? {}
    const post = await d1One('SELECT id FROM posts WHERE id = ?', [id])
    if (!post) return res.status(404).json({ error: 'Postingan tidak ditemukan.' })

    if (like) await d1('INSERT OR IGNORE INTO likes (post_id, account_id) VALUES (?, ?)', [id, req.account.accountId])
    else await d1('DELETE FROM likes WHERE post_id = ? AND account_id = ?', [id, req.account.accountId])
    res.json({ ok: true })
  } catch (error) {
    next(error)
  }
})

postsRouter.post('/comments', authenticate(true), async (req, res, next) => {
  try {
    const text = validateField(req.body?.text, 300)
    if (!text) return res.status(400).json({ error: 'Periksa isian komentar.' })
    const post = await d1One('SELECT id FROM posts WHERE id = ?', [req.body?.id])
    if (!post) return res.status(404).json({ error: 'Postingan tidak ditemukan.' })

    await d1('INSERT INTO comments (post_id, account_id, text) VALUES (?, ?, ?)', [
      req.body.id,
      req.account.accountId,
      text,
    ])
    res.status(201).json({ ok: true })
  } catch (error) {
    next(error)
  }
})

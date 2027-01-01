import { expect, it } from 'vitest'
import { embedUrl, parseYouTubeLink } from './music.ts'

it('reads YouTube and YouTube Music links', () => {
  expect(parseYouTubeLink('https://music.youtube.com/playlist?list=PLabc123')).toEqual({
    listId: 'PLabc123',
  })
  expect(parseYouTubeLink('https://youtu.be/dQw4w9WgXcQ?list=PLx1')).toEqual({
    videoId: 'dQw4w9WgXcQ',
    listId: 'PLx1',
  })
  expect(embedUrl({ listId: 'PLabc123' })).toBe(
    'https://www.youtube-nocookie.com/embed/videoseries?list=PLabc123',
  )
})

it('rejects other sites and unsafe IDs', () => {
  expect(parseYouTubeLink('https://youtube.com.evil.test/watch?v=abc')).toBeNull()
  expect(parseYouTubeLink('javascript:alert(1)')).toBeNull()
  expect(parseYouTubeLink('https://youtube.com/watch?v="><script>')).toBeNull()
  expect(parseYouTubeLink('not a link')).toBeNull()
})

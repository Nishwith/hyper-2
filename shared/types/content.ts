export type Source<T> = {
  local: string
  url: string
  entries: T[]
}

export type Founder = {
  name: string
  role: string
  bio: string
  image: string
  asset: string
  width: number
  height: number
}

export type PortfolioItem = {
  code: string
  date: string
  title: string
  type: 'post' | 'reel'
  width: number
  height: number
  url: string
  thumbnail: string
}

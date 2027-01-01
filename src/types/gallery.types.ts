export type RoomCategory =
  | 'green-bedroom'
  | 'white-bedroom'
  | 'secret-room'
  | 'sauna'
  | 'first-floor'
  | 'first-bathroom'
  | 'second-bathroom'
  | 'terrace'

export interface GalleryItem {
  id: string
  category: RoomCategory
  alt: string
  /** Full-screen photo */
  src: string
  /** Small copy for tiles; same as src when no light copy was uploaded */
  thumb: string
  featured: boolean
}

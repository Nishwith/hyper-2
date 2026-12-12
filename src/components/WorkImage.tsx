import { useState } from 'react'
import portfolio from '../../shared/content/portfolio.json'

// Curated focal points verified against uncropped thumbnails so every subject frames cleanly.
const focalPositions = [
  '50% 72%', // 01 SUV showcase
  '50% 44%', // 02 Behind the wheel
  '50% 50%', // 03 Red-carpet car event
  '50% 70%', // 04 Off-road shoot
  '50% 34%', // 05 The crew on location
  '50% 62%', // 06 Mud & machine
  '50% 58%', // 07 The unveil
  '50% 54%', // 08 Wait for the reveal
  '50% 50%', // 09 Showroom film · collab with Akhil Shaik
] as const

export function WorkImage({ index }: { index: number }) {
  const project = portfolio.entries[index]
  const [failed, setFailed] = useState(false)
  if (failed) return <span className="still-fallback">Project still unavailable</span>
  return <img
    src={project.thumbnail}
    width={project.width}
    height={project.height}
    alt={project.title}
    style={{ objectPosition: focalPositions[index] ?? '50% 50%' }}
    loading={index < 3 ? 'eager' : 'lazy'}
    decoding="async"
    referrerPolicy="no-referrer"
    onError={() => setFailed(true)}
  />
}

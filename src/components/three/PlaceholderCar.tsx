import type { Vec3 } from '../../data/story'
import { WHEELS } from './Car'

const Box = ({ at, size, color = '#c8140a' }: { at: Vec3; size: Vec3; color?: string }) => (
  <mesh position={at} castShadow><boxGeometry args={size} /><meshStandardMaterial color={color} roughness={0.35} metalness={0.2} /></mesh>
)

/** Shown when public/models/car.glb is missing. Its parts use the same names, so every animation still works. */
export default function PlaceholderCar() {
  return (
    <group>
      <Box at={[0, 0.46, 0]} size={[1.9, 0.5, 4.4]} />
      <Box at={[0, 0.92, -0.05]} size={[1.4, 0.44, 1.7]} color="#111013" />
      <Box at={[0, 0.14, 0]} size={[2, 0.08, 4.6]} color="#161514" />
      <Box at={[0, 1.2, -2.15]} size={[1.85, 0.05, 0.36]} color="#161514" />
      <group name="cover"><Box at={[0, 0.8, -1.35]} size={[1.1, 0.2, 0.9]} color="#1d1c1e" /></group>
      {Object.entries(WHEELS).map(([name, at]) => (
        <group key={name} name={name} position={[...at]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.33, 0.33, 0.34, 40]} /><meshStandardMaterial color="#1b1a19" roughness={0.9} /></mesh>
          <Box at={[0, 0, 0]} size={[0.36, 0.3, 0.05]} color="#8d8d90" />
          <Box at={[0, 0, 0]} size={[0.36, 0.05, 0.3]} color="#8d8d90" />
        </group>
      ))}
    </group>
  )
}

import type { Vec3 } from '../../data/sections'
import { WHEELS } from './Car'

const Box = ({ at, size, color = '#c8140a' }: { at: Vec3; size: Vec3; color?: string }) => (
  <mesh position={at} castShadow><boxGeometry args={size} /><meshStandardMaterial color={color} roughness={0.35} metalness={0.2} /></mesh>
)

/** Shown when public/models/f1-car.glb is missing. Its parts use the same names, so every animation still works. */
export default function PlaceholderCar() {
  return (
    <group>
      <Box at={[0, 0.42, 1.3]} size={[0.34, 0.24, 2]} />
      <Box at={[0, 0.36, 0.05]} size={[0.62, 0.46, 0.9]} />
      <Box at={[0.45, 0.32, -0.45]} size={[0.4, 0.42, 1.3]} />
      <Box at={[-0.45, 0.32, -0.45]} size={[0.4, 0.42, 1.3]} />
      <Box at={[0, 0.06, -0.1]} size={[1.3, 0.04, 3.2]} color="#161514" />
      <Box at={[0, 0.16, 2.3]} size={[1.4, 0.05, 0.4]} />
      <Box at={[0, 0.88, -1.95]} size={[0.98, 0.06, 0.4]} />
      <Box at={[0, 0.5, -1.9]} size={[0.06, 0.7, 0.3]} color="#161514" />
      <group name="cover"><Box at={[0, 0.76, -0.75]} size={[0.3, 0.42, 1.2]} /></group>
      <group name="steering" position={[0, 0.52, 0.45]}><mesh><torusGeometry args={[0.12, 0.016, 12, 32]} /><meshStandardMaterial color="#222" /></mesh></group>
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

import React from 'react'
import * as THREE from 'three'
import { useCanvasContext } from '@/threejs/canvas-utils/canvas-provider'

/**
 * A simple star field generated from a plane's vertices.  Each vertex
 * becomes a point which is displaced along the plane normal and shaded
 * via a shader material.  The stars pulse with time, fade with camera
 * distance, and tint according to a base color.
 */
const Space = () => {
    const { scene } = useCanvasContext()
    const materialRef = React.useRef<THREE.ShaderMaterial | null>(null)

    const planeColor = new THREE.Color(0x44aaff)

    const vertShader = /* glsl */ `
        uniform float time;
        varying float vDist;
        varying vec3 vNormal;
        void main() {
            // compute displacement along normal
            vec3 pos = position + normal * sin(time + length(position) * 0.1) * 5.0;
            vNormal = normalize(normalMatrix * normal);

            vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
            vDist = length(mvPosition);
            gl_Position = projectionMatrix * mvPosition;

            // make points a little larger
            gl_PointSize = 2.0 + 1.0 * sin(time + length(position));
        }
    `

    const fragShader = /* glsl */ `
        uniform vec3 color;
        varying float vDist;
        void main() {
            // simple circular point
            float r = length(gl_PointCoord - vec2(0.5));
            if (r > 0.5) discard;
            // fade based on camera distance
            float alpha = 1.0 - smoothstep(50.0, 150.0, vDist);
            gl_FragColor = vec4(color, alpha);
        }
    `

    React.useEffect(() => {
        if (!scene) return

        const stars = generateStars()
        scene.add(stars)
        return () => {
            scene.remove(stars)
            // dispose geometry and material
            stars.geometry.dispose()
            if (stars.material instanceof THREE.Material) stars.material.dispose()
        }
    }, [scene])

    const generateStars = () => {
        const uniforms: { [key: string]: THREE.IUniform } = {
            time: { value: 0 },
            color: { value: planeColor },
        }

        const geom = new THREE.PlaneGeometry(200, 200, 200, 200)
        geom.rotateX(-Math.PI / 2) // horizontal plane

        const mat = new THREE.ShaderMaterial({
            uniforms,
            vertexShader: vertShader,
            fragmentShader: fragShader,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
        })

        materialRef.current = mat
        const points = new THREE.Points(geom, mat)
        return points
    }

    React.useEffect(() => {
        let frameId: number
        const animate = () => {
            if (materialRef.current) {
                materialRef.current.uniforms.time.value += 0.02
            }
            frameId = requestAnimationFrame(animate)
        }
        animate()
        return () => cancelAnimationFrame(frameId)
    }, [])

    return null
}

export default Space

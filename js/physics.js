/**
 * Rapier 剛體物理：物品的重力與碰撞，以及種子飛行實驗。
 * 1 個場景單位約等於 2.5 公尺，因此重力與風速都乘上 S。
 */
const S = 0.4
const G = 9.81 * S

export async function createPhysics({ height, T, scene, props }) {
  const R = await import('../vendor/rapier.mjs')
  await (R.init ?? R.default.init)()
  const world = new R.World({ x: 0, y: -G, z: 0 })
  world.timestep = 1 / 60

  // 地形碰撞網格與海面
  const nx = 100, nz = 68, x0 = -10.5, z0 = -7, d = 0.21, vs = [], ix = []
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) vs.push(x0 + i * d, height(x0 + i * d, z0 + j * d), z0 + j * d)
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + nx + 1
      ix.push(a, b, a + 1, a + 1, b, b + 1)
    }
  world.createCollider(R.ColliderDesc.trimesh(new Float32Array(vs), new Uint32Array(ix)).setFriction(1))
  world.createCollider(R.ColliderDesc.cuboid(40, 0.5, 40).setTranslation(0, -0.5, 0).setFriction(0.8))

  const { Dynamic, KinematicPositionBased } = R.RigidBodyType
  for (const q of props) {
    const { x, y, z } = q.g.position
    q.body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, y, z).setCcdEnabled(true).setAngularDamping(1.2).setLinearDamping(0.2))
    const shape = q.kind === 'box' ? R.ColliderDesc.cuboid(0.13, 0.09, 0.1) : q.kind === 'ball' ? R.ColliderDesc.ball(q.r) : R.ColliderDesc.cylinder(q.h / 2, q.r * 0.9)
    world.createCollider(shape.setFriction(0.9).setRestitution(q.kind === 'ball' ? 0.55 : 0.15), q.body)
    if (q.kind === 'seedling') q.body.setAdditionalMass?.(0.02, false)
    q.body.setBodyType(KinematicPositionBased, false)
    q.mode = 'park'
  }

  let run = null
  const cloud = new T.InstancedMesh(new T.IcosahedronGeometry(0.075, 0), new T.MeshBasicMaterial({ color: '#fff', toneMapped: false }), 40)
  cloud.visible = false
  cloud.frustumCulled = false
  scene.add(cloud)
  const m = new T.Matrix4()

  let last = performance.now(), acc = 0
  const copy = (q) => {
    q.body.setTranslation(q.g.position, true)
    q.body.setRotation(q.g.quaternion, true)
  }
  const api = {
    /** v 為 true：由使用者拿著；false：放手，交給物理引擎 */
    hold(q, v) {
      copy(q)
      if (v) {
        q.body.setBodyType(KinematicPositionBased, true)
        q.mode = 'park'
      } else {
        q.body.setBodyType(Dynamic, true)
        q.body.setLinvel({ x: 0, y: 0, z: 0 }, true)
        q.body.setAngvel({ x: Math.random() - 0.5, y: 0, z: Math.random() - 0.5 }, true)
        q.mode = 'free'
        q.since = performance.now()
      }
    },
    park(q) {
      q.mode = 'park'
      q.body.setBodyType(KinematicPositionBased, true)
      q.body.setTranslation({ x: 0, y: -20, z: 0 }, true)
    },
    sync: copy,
    clearSeeds() {
      run?.list.forEach((o) => world.removeRigidBody(o.b))
      run = null
      cloud.visible = false
    },
    /** 從氣球釋放 40 粒種子。wind 為公尺／秒，方向朝島內（-x） */
    drop(seed, wind, from, done) {
      api.clearSeeds()
      const list = []
      for (let i = 0; i < 40; i++) {
        const j = (k) => (Math.random() - 0.5) * k
        const b = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(from.x + j(0.3), from.y + j(0.4), from.z + j(0.5)).setAngvel({ x: j(8), y: 9, z: j(8) }).setGravityScale(0))
        world.createCollider(R.ColliderDesc.ball(0.03).setFriction(1).setCollisionGroups(0x00020001), b)
        list.push({ b, vt: seed.vt * (0.8 + Math.random() * 0.45), x: from.x })
      }
      cloud.material.color.set(seed.color)
      cloud.visible = true
      run = { list, wind, t: 0, done }
    },
    step() {
      const now = performance.now()
      acc = Math.min(0.1, acc + (now - last) / 1000)
      last = now
      const active = props.some((q) => q.mode === 'free')
      if (!active && !run?.done) {
        acc = 0
        return false
      }
      while (acc > 1 / 60) {
        acc -= 1 / 60
        if (run?.done) fly(1 / 60)
        world.step()
      }
      for (const q of props)
        if (q.mode === 'free') {
          const p = q.body.translation(), r = q.body.rotation()
          q.g.position.set(p.x, p.y, p.z)
          q.g.quaternion.set(r.x, r.y, r.z, r.w)
          if (q.body.isSleeping() || now - q.since > 12000) q.mode = 'rest'
        }
      if (run) paint()
      return true
    },
  }
  function fly(dt) {
    run.t += dt
    let left = 0
    for (const o of run.list) {
      if (o.down) continue
      left++
      const p = o.b.translation(), v = o.b.linvel()
      // 線性阻力：下降時趨近終端速度 vt，水平趨近風速
      const k = 9.81 / o.vt, f = 1 / (1 + k * dt)
      const gust = run.wind * (0.8 + 0.35 * Math.sin(run.t * 2 + p.z)), side = run.wind * 0.12 * Math.sin(run.t * 1.7 + p.x)
      o.b.setLinvel({ x: (v.x - gust * S * k * dt) * f, y: (v.y - G * dt) * f, z: (v.z + side * S * k * dt) * f }, true)
      if (p.y < Math.max(0, height(p.x, p.z)) + 0.06 || p.x < -14) {
        o.down = true
        o.m = Math.max(0, (o.x - p.x) / S)
        o.b.setBodyType(R.RigidBodyType.Fixed, false)
      }
    }
    if (!left || run.t > 40) {
      const all = run.list.map((o) => o.m ?? Math.max(0, (o.x - o.b.translation().x) / S)).sort((a, b) => a - b), cb = run.done
      run.done = null
      cb({ all, mean: all.reduce((a, b) => a + b, 0) / all.length, max: all.at(-1) })
    }
  }
  function paint() {
    run.list.forEach((o, i) => {
      const p = o.b.translation(), r = o.b.rotation()
      m.makeRotationFromQuaternion(new T.Quaternion(r.x, r.y, r.z, r.w)).setPosition(p.x, p.y, p.z)
      cloud.setMatrixAt(i, m)
    })
    cloud.instanceMatrix.needsUpdate = true
  }
  return api
}

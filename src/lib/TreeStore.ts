import type { Id, TreeNodeBase } from './types'

export class TreeStore<T extends TreeNodeBase = TreeNodeBase> {
  private items: T[] = []
  private byId = new Map<Id, T>()
  private parentOf = new Map<Id, Id | null>()
  private childrenByParent = new Map<Id | null, Id[]>()
  private indexById = new Map<Id, number>()

  constructor(items: ReadonlyArray<T>) {
    this.reset(items)
  }

  reset(items: ReadonlyArray<T>): void {
    this.items = []
    this.byId.clear()
    this.parentOf.clear()
    this.childrenByParent.clear()
    this.indexById.clear()

    const ensureList = (p: Id | null) => {
      let list = this.childrenByParent.get(p)
      if (!list) {
        list = []
        this.childrenByParent.set(p, list)
      }
      return list
    }

    items.forEach((item, idx) => {
      if (this.byId.has(item.id)) {
        throw new Error(`Duplicate id: ${String(item.id)}`)
      }
      const normalizedParent: Id | null = (item.parent as Id | null) ?? null
      this.items.push(item as T)
      this.byId.set(item.id, item as T)
      this.indexById.set(item.id, idx)
      this.parentOf.set(item.id, normalizedParent)
      ensureList(normalizedParent).push(item.id)
    })
  }

  getAll(): T[] {
    return [...this.items]
  }

  getItem(id: Id): T | undefined {
    return this.byId.get(id)
  }

  getChildren(id: Id): T[] {
    const ids = this.childrenByParent.get(id) ?? []
    return ids.map((cid) => this.byId.get(cid)).filter(Boolean) as T[]
  }

  getAllChildren(id: Id): T[] {
    const result: T[] = []
    const stack: Id[] = [...(this.childrenByParent.get(id) ?? [])]
    while (stack.length) {
      const cur = stack.pop() as Id
      const node = this.byId.get(cur)
      if (node) {
        result.push(node)
        const kids = this.childrenByParent.get(cur)
        if (kids && kids.length) stack.push(...kids)
      }
    }
    return result
  }

  getAllParents(id: Id): T[] {
    const path: T[] = []
    let current: Id | null | undefined = id
    const guard = new Set<Id>()
    while (current != null) {
      if (guard.has(current)) throw new Error('Cycle detected in parent chain')
      guard.add(current)
      const node = this.byId.get(current)
      if (!node) break
      path.push(node)
      current = this.parentOf.get(current) ?? null
    }
    return path
  }

  addItem(item: T): void {
    if (this.byId.has(item.id)) {
      throw new Error(`Item with id ${String(item.id)} already exists`)
    }
    const normalizedParent: Id | null = (item.parent as Id | null) ?? null
    this.items.push(item)
    this.byId.set(item.id, item)
    this.parentOf.set(item.id, normalizedParent)
    this.indexById.set(item.id, this.items.length - 1)

    let list = this.childrenByParent.get(normalizedParent)
    if (!list) {
      list = []
      this.childrenByParent.set(normalizedParent, list)
    }
    list.push(item.id)
  }

  removeItem(id: Id): void {
    if (!this.byId.has(id)) return

    const toDelete = new Set<Id>()
    const stack: Id[] = [id]
    while (stack.length) {
      const cur = stack.pop() as Id
      if (toDelete.has(cur)) continue
      toDelete.add(cur)
      const kids = this.childrenByParent.get(cur)
      if (kids && kids.length) stack.push(...kids)
    }

    const parent = this.parentOf.get(id) ?? null
    if (parent !== null && !toDelete.has(parent)) {
      const list = this.childrenByParent.get(parent)
      if (list) this.childrenByParent.set(parent, list.filter((cid) => cid !== id))
    } else if (parent === null) {
      const roots = this.childrenByParent.get(null)
      if (roots) this.childrenByParent.set(null, roots.filter((cid) => cid !== id))
    }

    for (const delId of toDelete) {
      this.byId.delete(delId)
      this.parentOf.delete(delId)
      this.childrenByParent.delete(delId)
      this.indexById.delete(delId)
    }

    this.items = this.items.filter((it) => !toDelete.has(it.id))
    this.indexById.clear()
    this.items.forEach((it, idx) => this.indexById.set(it.id, idx))
  }

  updateItem(patch: Partial<T> & { id: Id }): void {
    const existing = this.byId.get(patch.id)
    if (!existing) throw new Error(`Item with id ${String(patch.id)} not found`)

    if ('parent' in patch) {
      const nextParent: Id | null = (patch.parent as Id | null) ?? null
      if (nextParent === patch.id) throw new Error('Cannot set parent to self')

      let p: Id | null | undefined = nextParent
      const guard = new Set<Id>()
      while (p != null) {
        if (guard.has(p)) break
        guard.add(p)
        if (p === patch.id) throw new Error('Cannot create cycle by reparenting')
        p = this.parentOf.get(p) ?? null
      }

      const prevParent = this.parentOf.get(patch.id) ?? null
      if (prevParent !== nextParent) {
        const oldList = this.childrenByParent.get(prevParent)
        if (oldList) this.childrenByParent.set(prevParent, oldList.filter((cid) => cid !== patch.id))
        let newList = this.childrenByParent.get(nextParent)
        if (!newList) {
          newList = []
          this.childrenByParent.set(nextParent, newList)
        }
        newList.push(patch.id)
        this.parentOf.set(patch.id, nextParent)
      }
    }

    const idx = this.indexById.get(patch.id)
    if (idx === undefined) throw new Error('Index not found (internal state corrupt)')
    const updated = { ...existing, ...patch, id: existing.id } as T
    this.items[idx] = updated
    this.byId.set(patch.id, updated)
  }
}

export default TreeStore
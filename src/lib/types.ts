export type Id = string | number

export interface TreeNodeBase {
  id: Id
  parent: Id | null
  [key: string]: unknown
}
'use client'

import { type ReactNode, useEffect, useState } from 'react'

import { type DialogName, useDialog } from 'providers/DialogProvider'

// Mounts (and thereby code-loads, when children are next/dynamic components)
// a dialog the first time it becomes visible, then keeps it mounted so close
// animations and repeat opens work. Keeps interaction-only dialog stacks
// (forms, galleries) out of the page's initial JS.
const LazyDialog = ({
  name,
  children
}: {
  name: DialogName
  children: ReactNode
}) => {
  const { visible } = useDialog(name)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    if (visible) setMounted(true)
  }, [visible])

  return mounted ? children : null
}

export default LazyDialog

'use client'

import React from 'react'

import propsConfig from '@configs/properties'

export const ScrubbedSkeleton = ({ value = '***' }: { value?: string }) => (
  <span
    style={{
      height: 'auto',
      minWidth: 12,
      textAlign: 'center',
      borderRadius: '4px',
      color: 'transparent',
      lineHeight: 'inherit',
      display: 'inline-block',
      backgroundColor: '#DDDDDD'
    }}
  >
    {value}
  </span>
)

// Replaces the scrubbed-data marker inside string children with the skeleton
// element. Implemented with plain React nodes — the previous version used
// renderToStaticMarkup, which drags the entire react-dom server renderer
// (~55KB gz) into every client bundle containing a property card. Every call
// site passes string (or string-array) children; non-string nodes render
// unchanged.
const ScrubbedText = React.memo(
  ({
    replace = '***',
    children
  }: {
    replace?: string
    children?: React.ReactNode
  }) => {
    // Static placeholder when no children are passed.
    if (typeof children === 'undefined') {
      return (
        <span>
          <ScrubbedSkeleton value={replace} />
        </span>
      )
    }

    const scrubbedRe = new RegExp(propsConfig.scrubbedDataString, 'gi')

    const processed = React.Children.toArray(children).map((child, idx) => {
      if (typeof child !== 'string' && typeof child !== 'number') return child

      const text = String(child)
      const parts = text.split(scrubbedRe)
      if (parts.length === 1) return text

      return parts.map((part, i) => (
        // eslint-disable-next-line react/no-array-index-key
        <React.Fragment key={`${idx}-${i}`}>
          {part}
          {i < parts.length - 1 && <ScrubbedSkeleton value={replace} />}
        </React.Fragment>
      ))
    })

    return <span>{processed}</span>
  }
)

ScrubbedText.displayName = 'ScrubbedText'

export default ScrubbedText

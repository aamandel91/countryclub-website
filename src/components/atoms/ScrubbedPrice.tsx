'use client'

import React from 'react'

import {
  formatEnglishPrice,
  type Primitive,
  toSafeNumber
} from 'utils/formatters'
import { scrubbed } from 'utils/properties'

import { ScrubbedSkeleton } from './ScrubbedText'

const ScrubbedPrice = React.memo(
  ({
    value = '',
    defaultValue = '$,$$$,$$$'
  }: {
    value?: Primitive
    defaultValue?: string
  }) => {
    const number = toSafeNumber(value)
    if (scrubbed(value) || !number) {
      return (
        <span>
          <ScrubbedSkeleton value={defaultValue} />
        </span>
      )
    } else {
      return <span>{formatEnglishPrice(number)}</span>
    }
  }
)
ScrubbedPrice.displayName = 'ScrubbedPrice'
export default ScrubbedPrice

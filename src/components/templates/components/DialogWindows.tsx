'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { useSearchParams } from 'next/navigation'

// CookieDialog stays statically imported: it decides on mount whether to
// auto-show the consent prompt, so it must always run. It's also tiny.
// The rest of the dialogs are interaction-only UI — they load on first open
// (see LazyDialog below), keeping their form stacks (react-hook-form, Joi,
// libphonenumber) out of every page's initial bundle.
import CookieDialog from '@shared/Dialogs/CookieDialog'

import {
  type DialogName,
  hasDialog,
  useDialog,
  useDialogContext
} from 'providers/DialogProvider'
import { useFeatures } from 'providers/FeaturesProvider'

const AuthDialog = dynamic(() => import('@shared/Dialogs/AuthDialog'), {
  ssr: false
})
const OtpAuthDialog = dynamic(() => import('@shared/Dialogs/OtpAuthDialog'), {
  ssr: false
})
const FavoriteRemoveDialog = dynamic(
  () => import('@shared/Dialogs/FavoriteRemoveDialog'),
  { ssr: false }
)
const ImageFavoriteRemoveDialog = dynamic(
  () => import('@shared/Dialogs/ImageFavoriteRemoveDialog'),
  { ssr: false }
)
const SaveSearchRemoveDialog = dynamic(
  () => import('@shared/Dialogs/SaveSearchRemoveDialog'),
  { ssr: false }
)

// Mounts (and thereby code-loads) a dialog the first time it becomes
// visible, then keeps it mounted so close animations and repeat opens work.
const LazyDialog = ({
  name,
  children
}: {
  name: DialogName
  children: React.ReactNode
}) => {
  const { visible } = useDialog(name)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    if (visible) setMounted(true)
  }, [visible])

  return mounted ? children : null
}

const DialogWindows = () => {
  const features = useFeatures()
  const params = useSearchParams()
  const { showDialogInstantly } = useDialogContext()
  const dialogName = params.get('dialog') || ''

  useEffect(() => {
    if (params && hasDialog(dialogName)) {
      showDialogInstantly(dialogName)
    }
  }, [])

  return (
    <>
      <LazyDialog name="auth">
        <AuthDialog />
      </LazyDialog>
      <LazyDialog name="otp-auth">
        <OtpAuthDialog />
      </LazyDialog>
      {features.favorites && (
        <LazyDialog name="remove-favorite">
          <FavoriteRemoveDialog />
        </LazyDialog>
      )}
      {features.saveSearch && (
        <LazyDialog name="delete-saved-search">
          <SaveSearchRemoveDialog />
        </LazyDialog>
      )}
      {features.imageFavorites && (
        <LazyDialog name="remove-image">
          <ImageFavoriteRemoveDialog />
        </LazyDialog>
      )}
      {features.cookieConsent && <CookieDialog />}
    </>
  )
}

export default DialogWindows

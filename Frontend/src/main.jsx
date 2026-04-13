import React from 'react'
import ReactDOM from 'react-dom/client'
import { Capacitor } from '@capacitor/core'
import { Keyboard } from '@capacitor/keyboard'
import App from './App.jsx'
import './index.css'

const isNativeAndroid = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'
const initialAppHeight = typeof window === 'undefined' ? 0 : window.innerHeight

const syncAppHeight = () => {
  const shouldLockToInitialHeight = isNativeAndroid && document.body.classList.contains('keyboard-open')
  const height = shouldLockToInitialHeight
    ? initialAppHeight
    : window.visualViewport?.height ?? window.innerHeight

  document.documentElement.style.setProperty('--app-height', `${height}px`)
}

syncAppHeight()

window.addEventListener('resize', syncAppHeight)
window.visualViewport?.addEventListener('resize', syncAppHeight)

if (Capacitor.isNativePlatform()) {
  Keyboard.addListener('keyboardDidShow', ({ keyboardHeight }) => {
    document.body.classList.add('keyboard-open')
    document.documentElement.style.setProperty('--keyboard-height', `${keyboardHeight}px`)
    syncAppHeight()

    const activeElement = document.activeElement
    if (activeElement instanceof HTMLElement) {
      window.setTimeout(() => {
        const rect = activeElement.getBoundingClientRect()
        const viewportHeight = window.visualViewport?.height ?? window.innerHeight
        const safeBottom = Math.max(24, keyboardHeight > 0 ? Math.min(96, keyboardHeight * 0.18) : 24)
        const hiddenBottom = rect.bottom - (viewportHeight - safeBottom)

        if (hiddenBottom > 0) {
          activeElement.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' })
        }
      }, 220)
    }
  })

  Keyboard.addListener('keyboardDidHide', () => {
    document.body.classList.remove('keyboard-open')
    document.documentElement.style.setProperty('--keyboard-height', '0px')
    syncAppHeight()
  })
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

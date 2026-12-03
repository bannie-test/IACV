import { createContext, useContext } from 'react'

export const CvContext = createContext(null)
/** { cv, edit(fn), lang, avatar, showAvatar, setAvatar } — edit(fn) mutates a draft copy of the current-language CV. */
export const useCv = () => useContext(CvContext)

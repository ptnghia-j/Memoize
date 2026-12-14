"use client";
import { useTheme } from 'next-themes'
import React, { useSyncExternalStore } from 'react'
import D3WordCloud from 'react-d3-cloud'

type Props = {
  formattedTopics: { text: string; value: number }[];
}

const fontSizeMapper = (word: {value: number}) => Math.log2(word.value) * 6 + 10;

// Client-only gate: server snapshot false, client snapshot true, no store.
const emptySubscribe = () => () => {}
const useIsMounted = () =>
  useSyncExternalStore(emptySubscribe, () => true, () => false)

const WordCloud = ({ formattedTopics }: Props) => {
  const theme = useTheme()
  // react-d3-cloud measures text with the DOM (document) inside its layout
  // engine, which crashes server rendering — the dashboard 500s in production
  // builds. The cloud is client-only: render it after mount.
  const isMounted = useIsMounted()

  if (!isMounted) {
    return null
  }

  return (
    <>
      <D3WordCloud
        height={550}
        font="Times"
        fontSize={fontSizeMapper}
        rotate={0}
        padding={10}
        data={formattedTopics.length > 0 ? formattedTopics : [{ text: "Flashcards", value: 10 }]}
        fill={theme.theme == "dark" ? "white": "dark"}
      />

    </>
  )
}

export default WordCloud
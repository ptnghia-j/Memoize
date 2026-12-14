"use client";

import { useCallback, useEffect, useRef, useState} from 'react'
import kaplay, { KAPLAYCtx } from 'kaplay'
import { world } from './scenes/world'
import { ticTacToe } from './scenes/ticTacToe'
import { loadSpriteHelper, entities } from './lib/helper'
import { QuizOverlay } from './quiz/quiz-overlay'

const Canvas: React.FC = () => {

	const isRunning = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [quizOpen, setQuizOpen] = useState(false);

  const useWorld = useCallback((k: KAPLAYCtx) => {
    world(k, () => setQuizOpen(true))
  }, [])

  const useloadSpriteHelper = useCallback((k: KAPLAYCtx) => {
    loadSpriteHelper(k)
  }, [])

  const useTicTacToe = useCallback((k: KAPLAYCtx) => {
    ticTacToe(k)
  }, [])

  // Park the world's key handlers while the quiz overlay owns the keyboard.
  useEffect(() => {
    entities.quizActive = quizOpen;
  }, [quizOpen])

	useEffect(() => {
    if (isRunning.current || !canvasRef || !canvasRef.current) {
      return;
    }
    isRunning.current = true;

		const k = kaplay({
      width: window.innerWidth,
      height: window.innerHeight,
      letterbox: true,
      global: false,
    })

    useloadSpriteHelper(k);

    const scenes = {
      world: useWorld,
      ticTacToe: useTicTacToe,

    }
   
    for (const [name, scene] of Object.entries(scenes)) {
      k.scene(name, () => scene(k))
    }

    k.go("world")

  //  add k to the dependency to track when it changes
	}, [useWorld, useloadSpriteHelper, useTicTacToe])

	return (
    <>
      <canvas ref={canvasRef}></canvas>
      <QuizOverlay open={quizOpen} onClose={() => setQuizOpen(false)} />
    </>
  )

}

export default Canvas

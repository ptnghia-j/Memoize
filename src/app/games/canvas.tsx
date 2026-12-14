"use client";

import { useCallback, useEffect, useRef} from 'react'
import kaplay, { KAPLAYCtx } from 'kaplay'
import { world } from './scenes/world'
import { ticTacToe } from './scenes/ticTacToe'
import { loadSpriteHelper } from './lib/helper'

const Canvas: React.FC = () => {

	const isRunning = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const useWorld = useCallback((k: KAPLAYCtx) => {
    world(k)
  }, [])

  const useloadSpriteHelper = useCallback((k: KAPLAYCtx) => {
    loadSpriteHelper(k)
  }, [])

  const useTicTacToe = useCallback((k: KAPLAYCtx) => {
    ticTacToe(k)
  }, [])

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

	return <canvas ref={canvasRef}></canvas>

}

export default Canvas


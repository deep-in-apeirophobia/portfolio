"use client"

import { useEffect, useState, useSyncExternalStore } from "react";

type DimensionData = {
	width: number,
	height: number,
	fake?: boolean
}

const SERVER_ONLY_DIMENSIONS = { width: 1000, height: 1000, fake: true }

let snapshot: DimensionData = SERVER_ONLY_DIMENSIONS;

const getServerSnapshot = () => SERVER_ONLY_DIMENSIONS;

const getSnapshot = () => {
	const { innerWidth: width, innerHeight: height } = window;

	if (snapshot.fake ||
		width !== snapshot.width ||
		height !== snapshot.height)
		snapshot = { width, height }

	return snapshot
}

const subscribe = (onChange: () => void) => {
	window.addEventListener('resize', onChange);
	return () => window.removeEventListener('resize', onChange);
}

const useWindowDimensions = () => useSyncExternalStore(
	subscribe, getSnapshot, getServerSnapshot);

export default useWindowDimensions;

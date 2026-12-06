"""Generate process narration with Supertonic F1. Arguments: model directory, WAV directory."""
import json
import sys
from pathlib import Path

import numpy as np
from supertonic import TTS

model, output = map(Path, sys.argv[1:])
output.mkdir(parents=True, exist_ok=True)
engine = TTS(model_dir=model, intra_op_num_threads=4)
voice = engine.get_voice_style("F1")
scenes = json.loads(Path(__file__).with_name("final-scenes.json").read_text("utf-8-sig"))
for index, scene in enumerate(scenes["process"]):
    np.random.seed(17)
    audio, _ = engine.synthesize(scene[4], voice_style=voice, lang="ko", speed=1.0, total_steps=10)
    if not np.isfinite(audio).all() or np.max(np.abs(audio)) < 0.01:
        raise ValueError(f"Invalid audio in scene {index + 1}")
    engine.save_audio(audio, str(output / f"process-{index}.wav"))

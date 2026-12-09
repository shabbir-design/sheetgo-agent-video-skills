import React from 'react';
import {Composition, CalculateMetadataFunction} from 'remotion';
import {AgentVideo, VideoProps, timeline, AD_FPS} from './AgentVideo';
import example from '../video.example.json';

// Duration follows the voice clips in props.lines[].dur, so every video fits its audio.
const calc: CalculateMetadataFunction<VideoProps> = ({props}) => ({durationInFrames: timeline(props).total});

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="AgentVideo" component={AgentVideo} fps={AD_FPS} width={1920} height={1080} durationInFrames={300} defaultProps={example as VideoProps} calculateMetadata={calc} />
    <Composition id="AgentVideoVertical" component={AgentVideo} fps={AD_FPS} width={1080} height={1920} durationInFrames={300} defaultProps={example as VideoProps} calculateMetadata={calc} />
  </>
);

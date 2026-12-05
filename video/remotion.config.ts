import {Config} from '@remotion/cli/config';

// 视频含大量 CSS 3D 透视变换，使用 angle 渲染器保证软件渲染环境下的一致性
Config.setChromiumOpenGlRenderer('angle');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setOverwriteOutput(true);

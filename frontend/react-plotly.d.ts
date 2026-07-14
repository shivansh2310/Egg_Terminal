declare module 'react-plotly.js' {
  import { Component } from 'react';
  import { PlotParams } from 'plotly.js';

  interface PlotProps {
    data: PlotParams['data'];
    layout?: Partial<PlotParams['layout']>;
    config?: Partial<PlotParams['config']>;
    style?: React.CSSProperties;
    className?: string;
    useResizeHandler?: boolean;
    onInitialized?: (figure: any, div: HTMLElement) => void;
    onUpdate?: (figure: any, div: HTMLElement) => void;
    onPurge?: (figure: any, div: HTMLElement) => void;
    onError?: (err: Error) => void;
  }

  export default class Plot extends Component<PlotProps> {}
}

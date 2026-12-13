import { render } from 'preact';
import './styles/tokens.css';
import './styles/components.css';
import './styles/workbench.css';
import { GalleryApp } from './workbench/GalleryApp';

render(<GalleryApp />, document.getElementById('app'));

import * as d3 from 'd3';

export function initGraph(container, config) {
    const svg = d3.select(container)
        .append('svg')
        .attr('width', config.width)
        .attr('height', config.height);

        
}

export function updateGraph() {

}   
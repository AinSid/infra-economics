// GPU Cluster Economics - Interactive Sankey Diagram
// Updated with comprehensive research report data (Jan 2026)

const TOTAL_INVESTMENT = 732000000; // $732M CAPEX

const sankeyData = {
    categories: [
        {
            id: 'compute',
            name: 'Compute Hardware',
            amount: 400000000,
            color: '#4A8B73',
            items: [
                { id: 'gpus', name: 'GPU Complex', amount: 275000000, desc: '8× H100 SXM5 per node @ $220k avg', detail: '1,250 nodes. NVLink switch fabric included.' },
                { id: 'oem', name: 'OEM Integration', amount: 50000000, desc: 'Assembly, testing, warranty', detail: 'Dell, Supermicro, HPE markup ~$40k/node' },
                { id: 'nics', name: 'Network NICs', amount: 37500000, desc: '10× ConnectX-7 per node', detail: '8 compute + 2 mgmt per node @ $12k avg' },
                { id: 'cpu_mem', name: 'CPU & Memory', amount: 25000000, desc: 'Xeon/EPYC + 2TB DDR5', detail: '$20k per node for host compute' },
                { id: 'local_storage', name: 'Local NVMe', amount: 12500000, desc: '30TB Gen5 per node', detail: 'OS + scratch storage @ $10k/node' }
            ]
        },
        {
            id: 'facility',
            name: 'Facility',
            amount: 270000000,
            color: '#C4884A',
            items: [
                { id: 'shell_mep', name: 'Shell & MEP', amount: 200000000, desc: '18MW data hall buildout', detail: '~$11M/MW for AI-optimized shell + MEP' },
                { id: 'liquid_cooling', name: 'Liquid Cooling', amount: 40000000, desc: 'Direct-to-chip systems', detail: 'CDUs, manifolds, piping for 40-100kW racks' },
                { id: 'electrical', name: 'Electrical Dist.', amount: 20000000, desc: 'Busways, PDUs, panels', detail: 'Medium voltage distribution throughout' },
                { id: 'security', name: 'Security & Access', amount: 10000000, desc: 'Cameras, biometrics', detail: 'Physical security and access control' }
            ]
        },
        {
            id: 'networking',
            name: 'Networking',
            amount: 45000000,
            color: '#E07A5F',
            items: [
                { id: 'switches', name: 'IB Switches', amount: 25000000, desc: '~700 QM9700 switches', detail: 'Quantum-2 NDR @ $35k avg. 3-tier fat-tree.' },
                { id: 'cabling', name: 'Cabling & Optics', amount: 20000000, desc: '20k+ links', detail: 'OSFP transceivers, AOC/DAC cables @ $1k avg' }
            ]
        },
        {
            id: 'site',
            name: 'Site Infra',
            amount: 12000000,
            color: '#5B9BBF',
            items: [
                { id: 'substation', name: 'Substation', amount: 8000000, desc: '50 MVA dedicated', detail: '69kV→12.47kV. 18-36 month queue.' },
                { id: 'land', name: 'Land', amount: 2000000, desc: '20 acres industrial', detail: 'Phoenix metro @ ~$244k/acre' },
                { id: 'fiber', name: 'Fiber', amount: 2000000, desc: 'Diverse paths', detail: 'Two carrier hotels, 400G uplinks' }
            ]
        },
        {
            id: 'storage',
            name: 'Storage',
            amount: 5000000,
            color: '#9B8BBF',
            items: [
                { id: 'flash', name: 'NVMe FS', amount: 4000000, desc: '10 PB Lustre/GPFS', detail: 'Checkpoint speed: 10TB in 30s' },
                { id: 'meta', name: 'Metadata', amount: 1000000, desc: 'SSD tier + caching', detail: 'Low-latency for small files' }
            ]
        }
    ]
};

function formatCurrency(value) {
    if (value >= 1000000000) return '$' + (value / 1000000000).toFixed(1) + 'B';
    if (value >= 1000000) return '$' + (value / 1000000).toFixed(0) + 'M';
    if (value >= 1000) return '$' + (value / 1000).toFixed(0) + 'K';
    return '$' + value;
}

function formatPercent(value) {
    return ((value / TOTAL_INVESTMENT) * 100).toFixed(1) + '%';
}

class SankeyDiagram {
    constructor(container) {
        this.container = container;
        this.tooltip = document.getElementById('tooltip');
        this.width = 1000;
        this.height = 575;
        this.isMobile = window.innerWidth <= 768;
        this.init();
    }

    init() {
        this.container.innerHTML = '';
        this.container.style.position = 'relative';

        this.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');

        // ViewBox Management
        var viewBoxWidth = this.width + 120; // Default desktop width including labels
        var viewBoxX = -120; // Default desktop offset

        if (this.isMobile) {
            // Zooming out slightly to prevent cropping on both sides
            viewBoxWidth = 520;
            viewBoxX = -55;

            // Force container to be 100%
            this.svg.style.width = '100%';
        } else {
            this.svg.style.width = '100%';
        }

        this.svg.setAttribute('viewBox', viewBoxX + ' 0 ' + viewBoxWidth + ' ' + this.height);
        this.svg.setAttribute('preserveAspectRatio', 'xMidYMin meet');
        this.svg.style.height = 'auto';
        this.svg.style.minHeight = '450px';
        this.container.appendChild(this.svg);

        this.render();
        this.bindEvents();

        // Handle resize
        window.addEventListener('resize', () => {
            var newIsMobile = window.innerWidth <= 768;
            if (this.isMobile !== newIsMobile) {
                window.location.reload();
            }
        });
    }

    render() {
        var categories = JSON.parse(JSON.stringify(sankeyData.categories));
        var nodeWidth = 14;

        // Default Desktop Config
        // Stretched as requested
        var sourceX = 50;
        var catX = 350;
        var itemX = 800;

        // Mobile Compression Config - Balanced
        if (this.isMobile) {
            sourceX = 20;
            catX = 160;
            itemX = 300;
        }

        // Count all items
        var allItems = [];
        var itemIndex = 0;
        for (var i = 0; i < categories.length; i++) {
            for (var j = 0; j < categories[i].items.length; j++) {
                allItems.push({
                    item: categories[i].items[j],
                    cat: categories[i],
                    globalIndex: itemIndex++
                });
            }
        }
        var totalItems = allItems.length;

        // Layout with equal spacing for items
        var marginTop = 30;
        var marginBottom = 30;
        var usableHeight = this.height - marginTop - marginBottom;

        // Items get equal vertical space
        var itemSlotHeight = usableHeight / totalItems;
        var itemNodeHeight = Math.min(itemSlotHeight * 0.5, 20);

        // Position all items with equal spacing
        for (var i = 0; i < allItems.length; i++) {
            var entry = allItems[i];
            entry.item.x = itemX;
            entry.item.y = marginTop + (i * itemSlotHeight) + (itemSlotHeight - itemNodeHeight) / 2;
            entry.item.height = itemNodeHeight;
            entry.item.color = entry.cat.color;
        }

        // Calculate category positions based on their items
        for (var i = 0; i < categories.length; i++) {
            var cat = categories[i];
            var catItems = allItems.filter(function (e) { return e.cat.id === cat.id; });

            if (catItems.length > 0) {
                var firstItem = catItems[0].item;
                var lastItem = catItems[catItems.length - 1].item;
                cat.y = firstItem.y;
                cat.height = (lastItem.y + lastItem.height) - firstItem.y;
            } else {
                cat.y = marginTop;
                cat.height = 30;
            }
            cat.x = catX;
        }

        // Source spans all categories
        var source = {
            x: sourceX,
            y: categories[0].y,
            height: (categories[categories.length - 1].y + categories[categories.length - 1].height) - categories[0].y,
            amount: TOTAL_INVESTMENT
        };

        this.drawLinks(source, categories, allItems, nodeWidth);
        this.drawNodes(source, categories, allItems, nodeWidth);
        this.drawLabels(source, categories, allItems, nodeWidth);
    }

    drawLinks(source, categories, allItems, nodeWidth) {
        var linksGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');

        // Source to categories - proportional flow widths
        var sourceY = source.y;
        for (var i = 0; i < categories.length; i++) {
            var cat = categories[i];
            var flowHeight = (cat.amount / source.amount) * source.height;

            var path = this.createFlow(
                source.x + nodeWidth, sourceY, flowHeight,
                cat.x, cat.y, cat.height,
                cat.color
            );
            path.setAttribute('data-name', cat.name);
            path.setAttribute('data-amount', cat.amount);
            path.setAttribute('data-desc', cat.items.length + ' components');
            linksGroup.appendChild(path);

            sourceY += flowHeight;
        }

        // Categories to items
        for (var i = 0; i < categories.length; i++) {
            var cat = categories[i];
            var catItems = allItems.filter(function (e) { return e.cat.id === cat.id; });

            var catFlowY = cat.y;
            for (var j = 0; j < catItems.length; j++) {
                var item = catItems[j].item;
                var flowHeight = (item.amount / cat.amount) * cat.height;

                var path = this.createFlow(
                    cat.x + nodeWidth, catFlowY, flowHeight,
                    item.x, item.y, item.height,
                    cat.color
                );
                path.setAttribute('data-name', item.name);
                path.setAttribute('data-amount', item.amount);
                path.setAttribute('data-desc', item.desc);
                path.setAttribute('data-detail', item.detail);
                linksGroup.appendChild(path);

                catFlowY += flowHeight;
            }
        }

        this.svg.appendChild(linksGroup);
    }

    createFlow(x0, y0, h0, x1, y1, h1, color) {
        var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        var midX = (x0 + x1) / 2;

        var d = 'M ' + x0 + ' ' + y0 +
            ' C ' + midX + ' ' + y0 + ', ' + midX + ' ' + y1 + ', ' + x1 + ' ' + y1 +
            ' L ' + x1 + ' ' + (y1 + h1) +
            ' C ' + midX + ' ' + (y1 + h1) + ', ' + midX + ' ' + (y0 + h0) + ', ' + x0 + ' ' + (y0 + h0) +
            ' Z';

        path.setAttribute('d', d);
        path.setAttribute('fill', color);
        path.setAttribute('fill-opacity', '0.4');
        path.setAttribute('class', 'sankey-link');

        return path;
    }

    drawNodes(source, categories, allItems, nodeWidth) {
        var nodesGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');

        // Source node
        var srcRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        srcRect.setAttribute('x', source.x);
        srcRect.setAttribute('y', source.y);
        srcRect.setAttribute('width', nodeWidth);
        srcRect.setAttribute('height', source.height);
        srcRect.setAttribute('fill', '#1A1A1A');
        srcRect.setAttribute('rx', 4);
        srcRect.setAttribute('class', 'sankey-node-rect');
        srcRect.setAttribute('data-name', 'Total CAPEX');
        srcRect.setAttribute('data-amount', source.amount);
        nodesGroup.appendChild(srcRect);

        // Category nodes
        for (var i = 0; i < categories.length; i++) {
            var cat = categories[i];
            var rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            rect.setAttribute('x', cat.x);
            rect.setAttribute('y', cat.y);
            rect.setAttribute('width', nodeWidth);
            rect.setAttribute('height', cat.height);
            rect.setAttribute('fill', cat.color);
            rect.setAttribute('rx', 4);
            rect.setAttribute('class', 'sankey-node-rect');
            rect.setAttribute('data-name', cat.name);
            rect.setAttribute('data-amount', cat.amount);
            nodesGroup.appendChild(rect);
        }

        // Item nodes
        for (var i = 0; i < allItems.length; i++) {
            var item = allItems[i].item;
            var rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            rect.setAttribute('x', item.x);
            rect.setAttribute('y', item.y);
            rect.setAttribute('width', nodeWidth);
            rect.setAttribute('height', item.height);
            rect.setAttribute('fill', item.color);
            rect.setAttribute('rx', 3);
            rect.setAttribute('class', 'sankey-node-rect');
            rect.setAttribute('data-name', item.name);
            rect.setAttribute('data-amount', item.amount);
            rect.setAttribute('data-desc', item.desc);
            rect.setAttribute('data-detail', item.detail);
            nodesGroup.appendChild(rect);
        }

        this.svg.appendChild(nodesGroup);
    }

    drawLabels(source, categories, allItems, nodeWidth) {
        var labelsGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');

        // Source label
        if (this.isMobile) {
            // Vertical Stacked Label for Mobile
            this.addLabel(labelsGroup, source.x - 12, source.y + source.height / 2 - 15, 'Total', 'end', 'label-title');
            this.addLabel(labelsGroup, source.x - 12, source.y + source.height / 2, 'CAPEX', 'end', 'label-title');
            // Smaller font for mobile amount
            var amountText = this.addLabel(labelsGroup, source.x - 12, source.y + source.height / 2 + 15, formatCurrency(source.amount), 'end', 'label-amount');
            if (amountText) amountText.style.fontSize = '12px';
        } else {
            // Standard Label
            this.addLabel(labelsGroup, source.x - 10, source.y + source.height / 2 - 10, 'Total CAPEX', 'end', 'label-title');
            this.addLabel(labelsGroup, source.x - 10, source.y + source.height / 2 + 14, formatCurrency(source.amount), 'end', 'label-amount');
        }

        // Category labels
        for (var i = 0; i < categories.length; i++) {
            var cat = categories[i];
            this.addLabel(labelsGroup, cat.x + nodeWidth + 10, cat.y + cat.height / 2 - 6, cat.name, 'start', 'label-name');
            this.addLabel(labelsGroup, cat.x + nodeWidth + 10, cat.y + cat.height / 2 + 10, formatCurrency(cat.amount), 'start', 'label-amount-small');
        }

        // Item labels - single line
        for (var i = 0; i < allItems.length; i++) {
            var item = allItems[i].item;
            var labelText = item.name + '  ' + formatCurrency(item.amount);
            this.addLabel(labelsGroup, item.x + nodeWidth + 10, item.y + item.height / 2 + 1, labelText, 'start', 'label-item');
        }

        this.svg.appendChild(labelsGroup);
    }

    addLabel(group, x, y, text, anchor, className) {
        var label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        label.setAttribute('x', x);
        label.setAttribute('y', y);
        label.setAttribute('text-anchor', anchor);
        label.setAttribute('dominant-baseline', 'middle');
        label.setAttribute('class', className);
        label.textContent = text;
        group.appendChild(label);
        return label;
    }

    bindEvents() {
        var self = this;
        // Re-bind to new elements
        var elements = this.svg.querySelectorAll('.sankey-link, .sankey-node-rect');
        for (var i = 0; i < elements.length; i++) {
            (function (el) {
                // Only bind hover for desktop
                if (!self.isMobile) {
                    el.addEventListener('mouseenter', function (e) { self.showTooltip(e, el); });
                    el.addEventListener('mousemove', function (e) { self.moveTooltip(e); });
                    el.addEventListener('mouseleave', function () { self.hideTooltip(el); });
                }
                // No click event for mobile since hover is removed
            })(elements[i]);
        }
    }

    showTooltip(e, el) {
        var name = el.getAttribute('data-name') || '';
        var amount = parseInt(el.getAttribute('data-amount')) || 0;
        var desc = el.getAttribute('data-desc') || '';
        var detail = el.getAttribute('data-detail') || '';

        this.tooltip.querySelector('.tooltip-title').textContent = name;
        this.tooltip.querySelector('.tooltip-amount').textContent = formatCurrency(amount);
        this.tooltip.querySelector('.tooltip-percent').textContent = formatPercent(amount) + ' of total CAPEX';
        this.tooltip.querySelector('.tooltip-description').textContent = desc + (detail ? ' — ' + detail : '');

        this.tooltip.classList.add('visible');
        this.moveTooltip(e);
        el.classList.add('highlight');
    }

    moveTooltip(e) {
        var x = e.clientX + 15;
        var y = e.clientY + 15;

        // Bounding box check for window edges
        if (x + 320 > window.innerWidth) x = e.clientX - 330;
        if (y + 150 > window.innerHeight) y = e.clientY - 160;

        this.tooltip.style.left = x + 'px';
        this.tooltip.style.top = y + 'px';
    }

    hideTooltip(el) {
        this.tooltip.classList.remove('visible');
        el.classList.remove('highlight');
    }
}

document.addEventListener('DOMContentLoaded', function () {
    new SankeyDiagram(document.getElementById('sankeyContainer'));

    // Mobile: tap to expand breakdown items
    document.querySelectorAll('.breakdown-item').forEach(function (item) {
        item.querySelector('.breakdown-header').addEventListener('click', function () {
            // Only toggle on mobile
            if (window.innerWidth <= 768) {
                // item.classList.toggle('expanded'); // Details are now always visible
            }
        });
    });
});

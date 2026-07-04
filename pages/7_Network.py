from __future__ import annotations

import os
from datetime import date, timedelta

import networkx as nx
import plotly.graph_objects as go
import streamlit as st

from analytics.network_engine import centrality_table, correlation_network, lead_lag_network
from services.api_client import APIError
from services.cache import load_metadata, load_prices

st.set_page_config(page_title="Market Network · IEMT", page_icon="🕸️", layout="wide")
st.title("Market Network")
st.caption("Edges reveal strong same-day relationships or directional lead–lag signals; they do not prove causation.")
api_url = os.getenv("EGG_API_URL", "http://localhost:8000")
try:
    dates, _ = load_metadata(api_url)
    end = date.fromisoformat(dates["max_date"])
    prices = load_prices(api_url, end - timedelta(days=2 * 365), end)
except (APIError, KeyError, ValueError) as exc:
    st.error(f"Could not load API data: {exc}")
    st.stop()

mode = st.sidebar.radio("Network", ["Correlation", "Lead–lag"])
threshold = st.sidebar.slider("Edge threshold", 0.20, 0.90, 0.65 if mode == "Correlation" else 0.35, 0.05)
if mode == "Correlation":
    graph = correlation_network(prices, threshold)
else:
    lag = st.sidebar.slider("Lag (days)", 1, 7, 1)
    graph = lead_lag_network(prices, lag, threshold)

positions = nx.spring_layout(graph, seed=42, weight="weight")
edge_x, edge_y = [], []
for source, target in graph.edges:
    x0, y0 = positions[source]
    x1, y1 = positions[target]
    edge_x.extend([x0, x1, None])
    edge_y.extend([y0, y1, None])
centrality = centrality_table(graph)
scores = centrality.set_index("market")["eigenvector"].to_dict() if not centrality.empty else {}
node_x = [positions[node][0] for node in graph]
node_y = [positions[node][1] for node in graph]
node_size = [14 + 45 * scores.get(node, 0) for node in graph]

fig = go.Figure()
fig.add_trace(go.Scatter(x=edge_x, y=edge_y, mode="lines", line=dict(width=1, color="#506273"), hoverinfo="skip"))
fig.add_trace(go.Scatter(x=node_x, y=node_y, mode="markers+text", text=list(graph.nodes), textposition="top center", marker=dict(size=node_size, color=[scores.get(node, 0) for node in graph], colorscale="YlOrRd", line_width=1), hovertemplate="%{text}<extra></extra>"))
if mode == "Lead–lag":
    for source, target in graph.edges:
        x0, y0 = positions[source]
        x1, y1 = positions[target]
        fig.add_annotation(x=x1, y=y1, ax=x0, ay=y0, xref="x", yref="y", axref="x", ayref="y", showarrow=True, arrowhead=2, arrowsize=.8, arrowwidth=1, arrowcolor="#8396a8", opacity=.7)
fig.update_layout(template="plotly_dark", height=700, showlegend=False, xaxis=dict(visible=False), yaxis=dict(visible=False), margin=dict(l=10, r=10, t=20, b=10))
st.plotly_chart(fig, use_container_width=True)
st.caption(f"{graph.number_of_nodes()} markets · {graph.number_of_edges()} relationships")
st.subheader("Centrality ranking")
st.dataframe(centrality.style.format({"degree": "{:.3f}", "betweenness": "{:.3f}", "eigenvector": "{:.3f}"}), hide_index=True, use_container_width=True)
